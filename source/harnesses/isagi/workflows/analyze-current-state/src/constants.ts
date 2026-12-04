import type { WorkflowAgentHarness } from '@yourtechbudstudio/isagi-workflow-sdk';

export type AgentProfile = {
  readonly harness: WorkflowAgentHarness;
  readonly model: string;
  readonly effort: string;
};

export const writer = {
  harness: 'antigravity',
  model: 'gemini-4-neon',
  effort: 'medium',
} satisfies AgentProfile;

export const reviewer = {
  harness: 'claude',
  model: 'opus',
  effort: 'medium',
} satisfies AgentProfile;

export const writerJudgment = {
  harness: 'antigravity',
  model: 'gemini-4-hydrogen',
  effort: 'low',
} satisfies AgentProfile;

export const reviewerJudgment = {
  harness: 'antigravity',
  model: 'gemini-4-hydrogen',
  effort: 'low',
} satisfies AgentProfile;
