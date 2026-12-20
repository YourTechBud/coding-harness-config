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
  harness: 'antigravity',
  model: 'gemini-4-neon',
  effort: 'medium',
} satisfies AgentProfile;

export const walkthroughPlanner = {
  harness: 'antigravity',
  model: 'gemini-4-neon',
  effort: 'high',
} satisfies AgentProfile;

export const walkthroughPlanReviewer = {
  harness: 'claude',
  model: 'opus',
  effort: 'high',
} satisfies AgentProfile;

export const walkthroughPlanWriterJudgment = {
  harness: 'antigravity',
  model: 'gemini-4-hydrogen',
  effort: 'low',
} satisfies AgentProfile;

export const walkthroughPlanReviewerJudgment = {
  harness: 'antigravity',
  model: 'gemini-4-hydrogen',
  effort: 'low',
} satisfies AgentProfile;

export const deckArchitect = {
  harness: 'antigravity',
  model: 'gemini-4-neon',
  effort: 'high',
} satisfies AgentProfile;
