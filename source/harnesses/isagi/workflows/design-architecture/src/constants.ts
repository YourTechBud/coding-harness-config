import type { WorkflowAgentHarness } from '@yourtechbudstudio/isagi-workflow-sdk';

export type AgentProfile = {
  readonly harness: WorkflowAgentHarness;
  readonly model: string;
  readonly effort: string;
};

export const reviewer = {
  harness: 'claude',
  model: 'opus',
  effort: 'high',
} satisfies AgentProfile;

export const writer = {
  harness: 'antigravity',
  model: 'gemini-4-neon',
  effort: 'high',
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
