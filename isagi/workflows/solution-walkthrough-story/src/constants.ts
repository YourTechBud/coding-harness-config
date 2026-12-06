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

export const lessonPlanner = {
  harness: 'antigravity',
  model: 'claude-opus-5-5',
  effort: 'high',
} satisfies AgentProfile;

export const deckArchitect = {
  harness: 'antigravity',
  model: 'gemini-4-neon',
  effort: 'high',
} satisfies AgentProfile;
