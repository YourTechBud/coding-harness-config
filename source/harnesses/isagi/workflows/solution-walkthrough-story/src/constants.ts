import type { WorkflowAgentHarness } from '@yourtechbudstudio/isagi-workflow-sdk';

export type AgentProfile = {
  readonly harness: WorkflowAgentHarness;
  readonly model: string;
  readonly effort: string;
};

export const deckBuilder = {
  harness: 'antigravity',
  model: 'gemini-4-neon',
  effort: 'medium',
} satisfies AgentProfile;

export const guide = {
  harness: 'claude',
  model: 'opus',
  effort: 'medium',
} satisfies AgentProfile;

export const walkthroughPlanner = {
  harness: 'claude',
  model: 'opus',
  effort: 'medium',
} satisfies AgentProfile;

export const walkthroughPlanReviewer = {
  harness: 'antigravity',
  model: 'gemini-4-neon',
  effort: 'medium',
} satisfies AgentProfile;

export const walkthroughPlanWriterJudgment = {
  harness: 'antigravity',
  model: 'gemini-helium',
  effort: 'low',
} satisfies AgentProfile;

export const walkthroughPlanReviewerJudgment = {
  harness: 'antigravity',
  model: 'gemini-helium',
  effort: 'low',
} satisfies AgentProfile;

export const deckArchitect = {
  harness: 'claude',
  model: 'opus',
  effort: 'medium',
} satisfies AgentProfile;
