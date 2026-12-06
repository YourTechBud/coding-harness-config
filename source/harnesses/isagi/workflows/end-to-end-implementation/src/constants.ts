import type { WorkflowAgentHarness } from '@yourtechbudstudio/isagi-workflow-sdk';

type AgentProfile = {
  readonly harness: WorkflowAgentHarness;
  readonly model: string;
  readonly effort: string;
};

export const uiAgent = {
  harness: 'claude',
  model: 'opus',
  effort: 'medium',
} satisfies AgentProfile;

export const uiReadinessJudgment = {
  harness: 'antigravity',
  model: 'gemini-4-hydrogen',
  effort: 'low',
} satisfies AgentProfile;

export const documentationAgent = {
  harness: 'antigravity',
  model: 'gemini-4-neon',
  effort: 'medium',
} satisfies AgentProfile;

export const commitAgent = {
  harness: 'antigravity',
  model: 'gemini-4-hydrogen',
  effort: 'medium',
} satisfies AgentProfile;

export const pullRequestAgent = {
  harness: 'antigravity',
  model: 'gemini-4-hydrogen',
  effort: 'medium',
} satisfies AgentProfile;

export const pullRequestExtraction = {
  harness: 'antigravity',
  model: 'gemini-4-hydrogen',
  effort: 'low',
} satisfies AgentProfile;
