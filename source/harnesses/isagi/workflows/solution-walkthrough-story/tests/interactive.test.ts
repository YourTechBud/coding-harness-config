import assert from 'node:assert/strict';
import test from 'node:test';

import type { AgentTurnParameters } from 'isagi-workflow-common-graphs';
import { agentTurnEnded, agentTurnInterrupted, assertDestinationsDeclared, subgraphParameters, visit, visitSubgraph } from 'isagi-workflow-common-graphs/testing';

import { guide } from '../src/constants.js';
import { WalkthroughInteractiveGraph } from '../src/graphs/interactive.js';
import { WalkthroughPlanGraph, type WalkthroughPlanParameters } from '../src/graphs/walkthrough-plan.js';
import { context, destination, withRepository, workflowHarness, writeWalkthroughPlan } from './fixtures.js';

const graph = WalkthroughInteractiveGraph;
const { paths } = context();

test('interactive mode plans and reviews the walkthrough, starts a Show Me guide, waits for Continue, amends sources, and returns its canonical outcome', async () => {
  await withRepository(async (repositoryPath) => {
    const harness = workflowHarness(repositoryPath);
    const start = graph.init(destination(repositoryPath), context());

    const inspected = await visit(graph, 'inspectWalkthroughPlan', harness.ctx, start);
    assert.equal(inspected.to, 'planWalkthrough');

    const plannerParams = subgraphParameters<WalkthroughPlanParameters>(graph, 'planWalkthrough', inspected.state);
    assert.deepEqual(plannerParams, {
      story: context().story,
      sources: context().sources,
      artifactPath: paths.walkthroughPlanPath,
      audienceProfile: context().audienceProfile,
    });
    const planned = visitSubgraph(graph, 'planWalkthrough', inspected.state, {
      outcomeId: 'reviewed',
      outcomeKind: 'success',
      output: { outcome: 'artifact-reviewed', artifactPath: paths.walkthroughPlanPath, reviewCount: 2 },
    });
    assert.equal(planned.to, 'confirmWalkthroughPlan');

    writeWalkthroughPlan(repositoryPath);
    const confirmed = await visit(graph, 'confirmWalkthroughPlan', harness.ctx, planned.state);
    assert.equal(confirmed.to, 'startGuide');

    const turn = subgraphParameters<AgentTurnParameters>(graph, 'startGuide', confirmed.state);
    assert.deepEqual(turn.session, { kind: 'spawn', ...guide });
    assert.deepEqual(turn.modifiers, [{ kind: 'skill', name: 'show-me' }]);
    assert.match(turn.prompt ?? '', new RegExp(`Walkthrough plan: ${paths.walkthroughPlanPath}`));
    const started = visitSubgraph(graph, 'startGuide', confirmed.state, agentTurnEnded({ agentSessionId: 11, paneId: 21 }));
    assert.equal(started.to, 'awaitDiscussion');

    const discussing = await visit(graph, 'awaitDiscussion', harness.ctx, started.state, { kind: 'user_continue' });
    assert.equal(discussing.result.type === 'suspend' ? discussing.result.wait.kind : null, 'user_continue');
    assert.equal(discussing.to, 'amendSources');

    const amendment = subgraphParameters<AgentTurnParameters>(graph, 'amendSources', discussing.state);
    assert.deepEqual(amendment.session, { kind: 'existing', agentSessionId: 11, paneId: 21 });
    assert.match(amendment.prompt ?? '', /Amend .*architecture.* and .*program/);
    const amended = visitSubgraph(graph, 'amendSources', discussing.state, agentTurnEnded({ agentSessionId: 11, paneId: 21 }));
    assert.equal(amended.to, 'closeGuide');

    const finished = await visit(graph, 'closeGuide', harness.ctx, amended.state);
    assert.equal(finished.to, 'completed');
    assert.deepEqual(harness.closedPanes, [21]);
    assert.deepEqual(graph.outcomes.completed!.output(finished.state), {
      outcome: 'interactive-walkthrough-completed',
      walkthroughPlanPath: paths.walkthroughPlanPath,
    });
  });
});

test('an existing walkthrough plan is reused without planning again', async () => {
  await withRepository(async (repositoryPath) => {
    writeWalkthroughPlan(repositoryPath);
    const inspected = await visit(graph, 'inspectWalkthroughPlan', workflowHarness(repositoryPath).ctx, graph.init(destination(repositoryPath), context()));
    assert.equal(inspected.to, 'startGuide');
  });
});

test('a missing walkthrough plan after planning fails confirmation', async () => {
  await withRepository(async (repositoryPath) => {
    const harness = workflowHarness(repositoryPath);
    const planned = visitSubgraph(graph, 'planWalkthrough', graph.init(destination(repositoryPath), context()), {
      outcomeId: 'reviewed',
      outcomeKind: 'success',
      output: { outcome: 'artifact-reviewed', artifactPath: paths.walkthroughPlanPath, reviewCount: 1 },
    });
    await assert.rejects(visit(graph, 'confirmWalkthroughPlan', harness.ctx, planned.state), /walkthrough plan/);
  });
});

test('a failed walkthrough plan subgraph fails the walkthrough', () => {
  const failed = visitSubgraph(graph, 'planWalkthrough', graph.init(destination('/workspace'), context()), {
    outcomeId: 'failed',
    outcomeKind: 'failure',
    output: { outcome: 'failed', reason: 'reviewer failed' },
  });
  assert.equal(failed.to, 'failed');
  assert.match(failed.state.failure?.message ?? '', /Walkthrough planning failed/);
});

test('an interrupted amendment fails the walkthrough and leaves the guide open', () => {
  const started = visitSubgraph(graph, 'startGuide', graph.init(destination('/workspace'), context()), agentTurnEnded({ agentSessionId: 11, paneId: 21 }));
  const interrupted = visitSubgraph(graph, 'amendSources', started.state, agentTurnInterrupted({ agentSessionId: 11, paneId: 21 }));
  assert.equal(interrupted.to, 'failed');
  assert.match(interrupted.state.failure?.message ?? '', /Amending the design documents/);
});

test('every node has one edge and every destination is declared', () => {
  assertDestinationsDeclared(graph);
  assertDestinationsDeclared(WalkthroughPlanGraph);
});
