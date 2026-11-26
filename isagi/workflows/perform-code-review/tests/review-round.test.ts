import assert from 'node:assert/strict';
import test from 'node:test';

import type { AgentTurnParameters, JudgmentParameters } from 'isagi-workflow-common-graphs';
import { agentTurnEnded, agentTurnInterrupted, assertDestinationsDeclared, judged, rejudged, subgraphParameters, visit, visitSubgraph } from 'isagi-workflow-common-graphs/testing';

import { reviewer, routingJudgment } from '../src/constants.js';
import { ReviewRoundGraph, type ReviewRoundParameters } from '../src/graphs/review-round.js';
import { initialReviewerPrompt } from '../src/prompts.js';
import { agent, destination, message, workflowHarness } from './fixtures.js';

const graph = ReviewRoundGraph;
const initial: ReviewRoundParameters = { context: 'Review scope and goal.', reviewer: null, fixerResponse: null, reviewRound: 1 };
const rereview: ReviewRoundParameters = { context: 'Review scope and goal.', reviewer: agent(11, 21), fixerResponse: 'Fixed the lifecycle issue. I declined the unrelated refactor.', reviewRound: 2 };

async function reviewed(parameters: ReviewRoundParameters, review: string, route: 'complete' | 'continue' | 'final-fixer' | 'human-decision') {
  const harness = workflowHarness({ 11: [message('assistant', review)] });
  const turned = visitSubgraph(graph, 'askReviewer', graph.init(destination, parameters), agentTurnEnded(agent(11, 21)));
  const read = await visit(graph, 'readReview', harness.ctx, turned.state);
  assert.equal(read.to, 'routeReview');
  return { harness, read, routed: visitSubgraph(graph, 'routeReview', read.state, judged(route)) };
}

test('spawns the reviewer with the skill modifier and the full context', () => {
  const prompt = initialReviewerPrompt('Review scope and goal.');
  assert.match(prompt, /^You are the reviewer in an Isagi code review workflow, working unattended\./);
  assert.match(prompt, /<review_request>\nReview scope and goal\.\n<\/review_request>/);
  assert.deepEqual(subgraphParameters<AgentTurnParameters>(graph, 'askReviewer', graph.init(destination, initial)), {
    label: 'Reviewer',
    session: { kind: 'spawn', ...reviewer },
    modifiers: [{ kind: 'skill', name: 'perform-code-review' }],
    prompt,
    feedback: { phase: 'Starting reviewer' },
  });
});

test('sends the fixer response verbatim inside the re-review template', () => {
  const turn = subgraphParameters<AgentTurnParameters>(graph, 'askReviewer', graph.init(destination, rereview));
  assert.deepEqual(turn.session, { kind: 'existing', agentSessionId: 11, paneId: 21 });
  assert.match(turn.prompt ?? '', /^The implementer has responded to your review:/);
  assert.match(turn.prompt ?? '', /<implementer_response>\nFixed the lifecycle issue\. I declined the unrelated refactor\.\n<\/implementer_response>/);
  assert.match(turn.prompt ?? '', /Run a re-review round:/);
  assert.match(turn.prompt ?? '', /end your response with the exact line \*\*No re-review needed\.\*\*/);
  assert.deepEqual(turn.feedback, { phase: 'Re-reviewing fixes' });
});

test('routes the latest review through the configured routing judgment', async () => {
  const { read } = await reviewed(initial, 'Concern: the lifecycle owner is unclear.', 'continue');
  const judgment = subgraphParameters<JudgmentParameters>(graph, 'routeReview', read.state);
  assert.deepEqual(judgment.profile, routingJudgment);
  assert.match(judgment.prompt, /lifecycle owner is unclear/);
  assert.deepEqual(judgment.feedback, { phase: 'Routing reviewer feedback' });
});

test('continue, final-fixer, and complete map to the fixer policy', async () => {
  const cases = [
    ['continue', { verdict: 'fix', afterFixer: 'rereview' }],
    ['final-fixer', { verdict: 'fix', afterFixer: 'complete' }],
    ['complete', { verdict: 'complete', afterFixer: 'rereview' }],
  ] as const;
  for (const [route, expected] of cases) {
    const review = 'Held Concern: the current evidence does not resolve ownership.\n\n## Human Escalation\n\nNo escalation.';
    const { routed } = await reviewed(rereview, review, route);
    assert.equal(routed.to, 'reviewed');
    const output = graph.outcomes.reviewed!.output(routed.state);
    assert.deepEqual(output, { outcome: 'reviewed', reviewer: agent(11, 21), review, ...expected });
  }
});

test('an explicit early human escalation pauses, then the reviewer restates its review and it is routed again', async () => {
  const review = '## Human Escalation\n\nEscalation required: the scope names no branch.';
  const { harness, routed } = await reviewed(initial, review, 'human-decision');
  assert.equal(routed.to, 'awaitHumanDecision');

  const paused = await visit(graph, 'awaitHumanDecision', harness.ctx, routed.state, { kind: 'user_continue' });
  assert.equal(paused.result.type === 'suspend' ? paused.result.wait.kind : null, 'user_continue');
  assert.match(harness.feedback.at(-1)?.message ?? '', /human escalation/);
  assert.equal(harness.logs.at(-1)?.message, 'Reviewer raised a human escalation before the first fixer turn; waiting for user resolution.');
  assert.equal(paused.to, 'restateReview');

  const restate = subgraphParameters<AgentTurnParameters>(graph, 'restateReview', paused.state);
  assert.deepEqual(restate.session, { kind: 'existing', agentSessionId: 11, paneId: 21 });
  assert.match(restate.prompt ?? '', /^The human has responded to your escalation/);
  assert.match(restate.prompt ?? '', /If you escalated before reviewing, perform the review now\./);
  assert.deepEqual(restate.feedback, { phase: 'Restating the review' });

  const restated = visitSubgraph(graph, 'restateReview', paused.state, agentTurnEnded(agent(11, 21)));
  assert.equal(restated.to, 'readReview');
  harness.histories[11] = [message('assistant', review), message('user', 'Review the feature branch.'), message('assistant', 'Discussed.'), message('user', 'restate'), message('assistant', 'Concern: the lifecycle owner is unclear.')];
  const read = await visit(graph, 'readReview', harness.ctx, restated.state);
  assert.equal(read.to, 'routeReview');
  const routedAgain = visitSubgraph(graph, 'routeReview', read.state, judged('continue'));
  assert.equal(routedAgain.to, 'reviewed');
  assert.deepEqual(graph.outcomes.reviewed!.output(routedAgain.state), {
    outcome: 'reviewed',
    reviewer: agent(11, 21),
    review: 'Concern: the lifecycle owner is unclear.',
    verdict: 'fix',
    afterFixer: 'rereview',
  });
});

test('an interrupted restatement fails the review', () => {
  const restated = visitSubgraph(graph, 'restateReview', { ...graph.init(destination, rereview), route: 'human-decision' }, agentTurnInterrupted(agent(11, 21), 'session_died'));
  assert.equal(restated.to, 'failed');
});

test('a later escalation names its review round', async () => {
  const { harness, routed } = await reviewed(rereview, '## Human Escalation\n\nEscalation required: ownership.', 'human-decision');
  await visit(graph, 'awaitHumanDecision', harness.ctx, routed.state, { kind: 'user_continue' });
  assert.equal(harness.logs.at(-1)?.message, 'Reviewer raised a human escalation in review round 2; waiting for user resolution.');
});

test('a rejudge reads the reviewer latest turn again before routing it', async () => {
  const { read } = await reviewed(initial, 'Concern: unclear.', 'continue');
  const again = visitSubgraph(graph, 'routeReview', read.state, rejudged());
  assert.equal(again.to, 'readReview');
  assert.equal(again.state.route, null);
});

test('a dead reviewer session fails, and a missing review fails the step so Retry reads it again', async () => {
  const died = visitSubgraph(graph, 'askReviewer', graph.init(destination, initial), agentTurnInterrupted(agent(11, 21), 'Reviewer was interrupted in pane 21: session_died'));
  assert.equal(died.to, 'failed');
  assert.deepEqual(graph.outcomes.failed!.output(died.state), {
    outcome: 'failed',
    failure: { message: 'Reviewer turn failed', diagnostic: 'Reviewer turn failed: Reviewer was interrupted in pane 21: session_died' },
  });

  const turned = visitSubgraph(graph, 'askReviewer', graph.init(destination, initial), agentTurnEnded(agent(11, 21)));
  const harness = workflowHarness();
  await assert.rejects(visit(graph, 'readReview', harness.ctx, turned.state), /reviewer session 11 has no complete assistant turn to inspect\./);
  assert.deepEqual(harness.feedback, [{ kind: 'error', phase: 'Review loop failed', message: 'No reviewer response was found' }]);
});

test('every node has one edge and every destination is declared', () => {
  assertDestinationsDeclared(graph);
});
