import {
  complete,
  createGraph,
  edge,
  operation,
  outcome,
  reduce,
  subgraph,
  suspend,
  wait,
} from '@yourtechbudstudio/isagi-workflow-sdk';
import { agentTurn, failStep, ownedPane, type AgentTurnOutput } from 'isagi-workflow-common-graphs';

import { guide } from '../constants.js';
import { assertExpectedFile } from '../contracts.js';
import { walkthroughPlanExists } from '../curriculum-v3.js';
import { interactiveAmendmentPrompt, interactiveWalkthroughPrompt } from '../prompts.js';
import {
  SHOW_ME_MODIFIER,
  errorText,
  must,
  promptInput,
  type Failed,
  type Failure,
  type InteractiveWalkthroughCompleted,
  type WalkthroughContext,
} from './context.js';
import { WalkthroughPlanGraph, type WalkthroughPlanOutput, type WalkthroughPlanParameters } from './walkthrough-plan.js';

export type InteractiveWalkthroughOutput = InteractiveWalkthroughCompleted | Failed;

type State = {
  readonly repositoryPath: string;
  readonly context: WalkthroughContext;
  readonly walkthroughPlanReady: boolean;
  readonly planResult: WalkthroughPlanOutput | null;
  readonly turn: AgentTurnOutput | null;
  readonly amendment: AgentTurnOutput | null;
  readonly failure: Failure | null;
};

// Plans and independently reviews a concise interactive walkthrough directly from the three design
// documents (reusing an existing plan when present), then starts a guide for the user until they
// press Continue. The guide then amends the design documents and story issue with settled changes.
export const WalkthroughInteractiveGraph = createGraph<State, {}, WalkthroughContext, InteractiveWalkthroughOutput>({
  key: 'WalkthroughInteractive',
  title: 'Interactive walkthrough',
  init: (destination, context) => ({
    repositoryPath: destination.worktreePath,
    context,
    walkthroughPlanReady: false,
    planResult: null,
    turn: null,
    amendment: null,
    failure: null,
  }),
  state: {
    repositoryPath: reduce.replace<string>(),
    context: reduce.replace<WalkthroughContext>(),
    walkthroughPlanReady: reduce.replace<boolean>(),
    planResult: reduce.replace<WalkthroughPlanOutput | null>(),
    turn: reduce.replace<AgentTurnOutput | null>(),
    amendment: reduce.replace<AgentTurnOutput | null>(),
    failure: reduce.replace<Failure | null>(),
  },
  entry: 'inspectWalkthroughPlan',
  nodes: {
    inspectWalkthroughPlan: operation<State, State>(async (ctx, state) => {
      const { paths } = state.context;
      if (!walkthroughPlanExists(state.repositoryPath, paths)) return complete();
      await ctx.log('info', `Reusing existing walkthrough plan ${paths.walkthroughPlanPath}; walkthrough planning is skipped.`);
      return complete({ update: { walkthroughPlanReady: true } });
    }, { title: 'Reuse the existing walkthrough plan' }),

    planWalkthrough: subgraph<State, State, WalkthroughPlanParameters, WalkthroughPlanOutput>({
      graph: WalkthroughPlanGraph,
      title: 'Plan and review the interactive walkthrough',
      parameters: (state) => ({
        story: state.context.story,
        sources: state.context.sources,
        artifactPath: state.context.paths.walkthroughPlanPath,
        audienceProfile: state.context.audienceProfile,
      }),
      onResult: (_state, { output }) => ({ planResult: output }),
    }),

    confirmWalkthroughPlan: operation<State, State>(async (ctx, state) => {
      try {
        assertExpectedFile(state.repositoryPath, state.context.paths.walkthroughPlanPath, 'walkthrough plan');
      } catch (error) {
        return failStep(ctx, { phase: 'Solution walkthrough failed', message: 'The walkthrough plan was not written.' }, errorText(error));
      }
      return complete({ update: { walkthroughPlanReady: true } });
    }, { title: 'Confirm the reviewed walkthrough plan' }),

    startGuide: agentTurn<State, State>({
      title: 'Start the guide',
      parameters: (state) => ({
        label: 'Interactive walkthrough',
        session: { kind: 'spawn', ...guide },
        modifiers: SHOW_ME_MODIFIER,
        prompt: interactiveWalkthroughPrompt(promptInput(state)),
        feedback: { phase: 'Starting the interactive walkthrough', message: 'The guide will walk you through the reviewed design plan.' },
      }),
      onResult: (_state, turn) => ({ turn }),
    }),

    awaitDiscussion: operation<State, State>(async (ctx) => {
      await ctx.setUiFeedback({
        phase: 'Interactive walkthrough in progress',
        message: 'Continue the discussion in the guide pane. Press workflow Continue when you are finished; the guide will then amend the design documents and the story issue if needed.',
      });
      return suspend({ wait: wait.userContinue() });
    }, { title: 'Wait for the discussion to finish' }),

    amendSources: agentTurn<State, State>({
      title: 'Amend the design documents and story',
      parameters: (state) => ({
        label: 'Walkthrough amendment',
        session: { kind: 'existing', ...must(state.turn, 'guide turn').agent },
        prompt: interactiveAmendmentPrompt(promptInput(state)),
        feedback: { phase: 'Amending design documents', message: 'The guide is recording what the walkthrough settled in the design documents and the story issue.' },
      }),
      onResult: (_state, amendment) => ({ amendment }),
    }),

    closeGuide: operation<State, State>(async (ctx, state) => {
      await ctx.closePane(ownedPane(must(state.turn, 'guide turn').agent));
      return complete();
    }, { title: 'Close the guide' }),
  },
  edges: {
    afterInspectWalkthroughPlan: edge<State, State>({
      from: 'inspectWalkthroughPlan',
      to: ['startGuide', 'planWalkthrough'],
      choose: (state) => ({ to: state.walkthroughPlanReady ? 'startGuide' : 'planWalkthrough' }),
    }),
    afterPlanWalkthrough: edge<State, State>({
      from: 'planWalkthrough',
      to: ['confirmWalkthroughPlan', 'failed'],
      choose: (state) => {
        const result = must(state.planResult, 'walkthrough plan result');
        if (result.outcome === 'failed') {
          return { to: 'failed', update: { failure: { message: 'Walkthrough planning failed.', diagnostic: result.reason } } };
        }
        return { to: 'confirmWalkthroughPlan' };
      },
    }),
    afterConfirmWalkthroughPlan: edge<State, State>({ from: 'confirmWalkthroughPlan', to: ['startGuide'], choose: () => ({ to: 'startGuide' }) }),
    afterStartGuide: edge<State, State>({
      from: 'startGuide',
      to: ['awaitDiscussion', 'failed'],
      choose: (state) => {
        const turn = must(state.turn, 'guide turn');
        if (turn.outcome === 'interrupted') return { to: 'failed', update: { failure: { message: 'The interactive walkthrough guide failed.', diagnostic: turn.reason } } };
        return { to: 'awaitDiscussion' };
      },
    }),
    afterAwaitDiscussion: edge<State, State>({
      from: 'awaitDiscussion',
      to: ['amendSources'],
      choose: (_state, event) => {
        if (event.kind !== 'user_continue') throw new Error(`The interactive walkthrough resumed with an unexpected ${event.kind} event.`);
        return { to: 'amendSources' };
      },
    }),
    afterAmendSources: edge<State, State>({
      from: 'amendSources',
      to: ['closeGuide', 'failed'],
      choose: (state) => {
        const amendment = must(state.amendment, 'amendment turn');
        if (amendment.outcome === 'interrupted') {
          return {
            to: 'failed',
            update: { failure: { message: 'Amending the design documents after the walkthrough failed. The guide pane remains open.', diagnostic: amendment.reason } },
          };
        }
        return { to: 'closeGuide' };
      },
    }),
    afterCloseGuide: edge<State, State>({ from: 'closeGuide', to: ['completed'], choose: () => ({ to: 'completed' }) }),
  },
  outcomes: {
    completed: outcome({
      kind: 'success',
      title: 'Interactive walkthrough completed',
      output: (state) => ({ outcome: 'interactive-walkthrough-completed', walkthroughPlanPath: state.context.paths.walkthroughPlanPath }),
    }),
    failed: outcome({
      kind: 'failure',
      title: 'Interactive walkthrough failed',
      output: (state) => ({ outcome: 'failed', failure: must(state.failure, 'failure') }),
    }),
  },
});
