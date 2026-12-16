import type { WorkflowAgentHarness } from "@yourtechbudstudio/isagi-workflow-sdk";

export type AgentProfile = {
  readonly harness: WorkflowAgentHarness;
  readonly model: string;
  readonly effort: string;
};

export const fixer = {
  harness: "antigravity",
  model: "gemini-4-neon",
  effort: "medium",
} satisfies AgentProfile;

export const reviewer = {
  harness: "claude",
  model: "opus",
  effort: "medium",
} satisfies AgentProfile;

export const routingJudgment = {
  harness: "antigravity",
  model: "gemini-4-hydrogen",
  effort: "low",
} satisfies AgentProfile;

/** Review rounds that may end still needing fixes before the human decides whether the loop goes on. The reviewer is never told about it. */
export const reviewRoundCap = 6;
