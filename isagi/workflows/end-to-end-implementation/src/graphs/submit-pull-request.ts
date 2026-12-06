import { complete, createGraph, edge, operation, outcome, reduce, subgraph, suspend, wait, type EdgeDecision, type GraphUpdate } from '@yourtechbudstudio/isagi-workflow-sdk';
import { agentTurn, createJudgmentGraph, type AgentTurnOutput, type JudgmentOutput, type JudgmentParameters } from 'isagi-workflow-common-graphs';

import { pullRequestAgent, pullRequestExtraction } from '../constants.js';
import { latestAssistantTurnText } from '../judgments.js';
import { parsePullRequestReport, pullRequestExtractionPrompt, pullRequestPrompt, verifyPullRequest, type PullRequestReport } from '../pull-request.js';
import { designPaths, entryPlanPath, errorText, must, type Failed, type Failure, type PullRequestResult } from './context.js';

export type PullRequestParameters = { readonly story: string };
export type PullRequestOutput = { readonly outcome: 'submitted'; readonly pullRequest: PullRequestResult } | Failed;

type State = {
  readonly repositoryPath: string;
  readonly story: string;
  readonly turn: AgentTurnOutput | null;
  readonly reply: string | null;
  readonly report: PullRequestReport | null;
  readonly pullRequest: PullRequestResult | null;
  readonly unverified: string | null;
  readonly failure: Failure | null;
};

const PullRequestExtraction = createJudgmentGraph({ key: 'EndToEndImplementationPullRequestExtraction', title: 'Extract the pull request', parse: parsePullRequestReport });

// A foreground agent writes the description, opens the pull request against main, and reports it in its
// own pane, which stays open for the user. A headless extraction turns the agent's latest reply into
// structured details for the workflow to verify. When verification fails, the user resolves it with
// the agent and Continue reads the agent's latest reply again.
export const PullRequestGraph = createGraph<State, {}, PullRequestParameters, PullRequestOutput>({
  key: 'EndToEndImplementationPullRequest',
  title: 'Submit the pull request',
  init: (destination, parameters) => ({ repositoryPath: destination.worktreePath, ...parameters, turn: null, reply: null, report: null, pullRequest: null, unverified: null, failure: null }),
  state: {
    repositoryPath: reduce.replace<string>(),
    story: reduce.replace<string>(),
    turn: reduce.replace<AgentTurnOutput | null>(),
    reply: reduce.replace<string | null>(),
    report: reduce.replace<PullRequestReport | null>(),
    pullRequest: reduce.replace<PullRequestResult | null>(),
    unverified: reduce.replace<string | null>(),
    failure: reduce.replace<Failure | null>(),
  },
  entry: 'submit',
  nodes: {
    submit: agentTurn<State, State>({
      title: 'Submit the pull request',
      parameters: (state) => ({
        label: 'Pull-request submission',
        session: { kind: 'spawn', ...pullRequestAgent },
        prompt: pullRequestPrompt({ worktreePath: state.repositoryPath, story: state.story, ...designPaths, entryPlanPath }),
        feedback: { phase: 'Submitting pull request', message: 'Preparing the description and targeting main.' },
      }),
      onResult: (_state, turn) => ({ turn }),
    }),

    readReply: operation<State, State>(async (ctx, state) => {
      const { agentSessionId } = must(state.turn, 'pull-request session').agent;
      const reply = latestAssistantTurnText(await ctx.getConversationHistory(agentSessionId));
      if (reply) return complete({ update: { reply, unverified: null } });
      return complete({ update: { reply: null, unverified: `Pull-request session ${agentSessionId} has no complete assistant turn to read.` } });
    }, { title: "Read the pull-request agent's report" }),

    extract: subgraph<State, State, JudgmentParameters, JudgmentOutput<PullRequestReport>>({
      graph: PullRequestExtraction,
      title: 'Extract the pull request',
      parameters: (state) => ({
        label: 'pull-request report',
        profile: pullRequestExtraction,
        prompt: pullRequestExtractionPrompt(must(state.reply, 'pull-request report')),
        feedback: { phase: 'Reading the pull-request report' },
      }),
      // A re-extraction reads the agent's latest reply again first.
      onResult: (_state, { output }) => ({ report: output.outcome === 'judged' ? output.route : null }),
    }),

    verify: operation<State, State>(async (_ctx, state) => {
      try {
        return complete({ update: { pullRequest: verifyPullRequest(must(state.report, 'pull-request report'), state.story), unverified: null } });
      } catch (error) {
        return complete({ update: { pullRequest: null, unverified: errorText(error) } });
      }
    }, { title: 'Verify the pull request' }),

    resolveSubmission: operation<State, State>(async (ctx, state) => {
      const { paneId } = must(state.turn, 'pull-request session').agent;
      const reason = must(state.unverified, 'unverified submission');
      await ctx.setUiFeedback({ kind: 'warning', phase: 'Pull request not verified', message: `${reason} Resolve it with the agent in pane ${paneId}, then select Continue to read its latest report.` });
      await ctx.log('warning', `Pull-request submission could not be verified: ${reason}`);
      return suspend({ wait: wait.userContinue('The pull request could not be verified. Resolve it with the agent, then Continue.') });
    }, { title: 'Ask the user to resolve the submission' }),

    record: operation<State, State>(async (ctx, state) => {
      const pullRequest = must(state.pullRequest, 'pull request');
      await ctx.log('info', `Pull request #${pullRequest.number} submitted from ${pullRequest.headBranch} to main: ${pullRequest.url}.`);
      return complete();
    }, { title: 'Record the pull request' }),
  },
  edges: {
    afterSubmit: edge<State, State>({ from: 'submit', to: ['readReply', 'failed'], choose: afterTurn }),
    afterReadReply: edge<State, State>({ from: 'readReply', to: ['extract', 'resolveSubmission'], choose: (state) => ({ to: state.reply ? 'extract' : 'resolveSubmission' }) }),
    afterExtract: edge<State, State>({ from: 'extract', to: ['verify', 'readReply'], choose: (state) => ({ to: state.report ? 'verify' : 'readReply' }) }),
    afterVerify: edge<State, State>({ from: 'verify', to: ['record', 'resolveSubmission'], choose: (state) => ({ to: state.pullRequest ? 'record' : 'resolveSubmission' }) }),
    afterResolveSubmission: edge<State, State>({
      from: 'resolveSubmission',
      to: ['readReply'],
      choose: (_state, event) => {
        if (event.kind !== 'user_continue') throw new Error(`Pull-request submission could not continue: expected user Continue, received ${event.kind}.`);
        return { to: 'readReply' };
      },
    }),
    afterRecord: edge<State, State>({ from: 'record', to: ['submitted'], choose: () => ({ to: 'submitted' }) }),
  },
  outcomes: {
    submitted: outcome({ kind: 'success', title: 'Pull request submitted', output: (state) => ({ outcome: 'submitted', pullRequest: must(state.pullRequest, 'pull request') }) }),
    failed: outcome({ kind: 'failure', title: 'Pull request not submitted', output: (state) => ({ outcome: 'failed', failure: must(state.failure, 'failure') }) }),
  },
});

// A dead agent session cannot be steered, so it fails the step with its reason.
function afterTurn(state: State): EdgeDecision<GraphUpdate<State>> {
  const turn = must(state.turn, 'pull-request session');
  if (turn.outcome === 'ended') return { to: 'readReply' };
  return { to: 'failed', update: { failure: { message: 'Pull-request submission failed', diagnostic: turn.reason } } };
}
