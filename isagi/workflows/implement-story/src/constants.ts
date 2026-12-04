import type { WorkflowAgentHarness } from '@yourtechbudstudio/isagi-workflow-sdk';

export type AgentProfile = {
  readonly harness: WorkflowAgentHarness;
  readonly model: string;
  readonly effort: string;
};

export const planner = {
  harness: 'antigravity',
  model: 'gemini-4-neon',
  effort: 'high',
} satisfies AgentProfile;
