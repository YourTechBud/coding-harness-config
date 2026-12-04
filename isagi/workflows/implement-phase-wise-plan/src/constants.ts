import type { WorkflowAgentHarness } from "@yourtechbudstudio/isagi-workflow-sdk";

export type ImplementerKind = "ui-heavy" | "prose-heavy" | "generic";

export type ImplementerProfile = {
  readonly kind: ImplementerKind;
  readonly harness: WorkflowAgentHarness;
  readonly model: string;
  readonly effort: string;
};

export const implementerGeneric = {
  kind: "generic",
  harness: "antigravity",
  model: "gemini-4-neon",
  effort: "medium",
} satisfies ImplementerProfile;

export const implementerUiHeavy = {
  kind: "ui-heavy",
  harness: "claude",
  model: "opus",
  effort: "medium",
} satisfies ImplementerProfile;

export const implementerProseHeavy = {
  kind: "prose-heavy",
  harness: "antigravity",
  model: "gemini-4-neon",
  effort: "medium",
} satisfies ImplementerProfile;

export const headlessJudgment = {
  harness: "antigravity",
  model: "gemini-4-hydrogen",
  effort: "low",
} satisfies {
  readonly harness: WorkflowAgentHarness;
  readonly model: string;
  readonly effort: string;
};

export const commitAgent = {
  harness: "antigravity",
  model: "gemini-4-hydrogen",
  effort: "medium",
} satisfies {
  readonly harness: WorkflowAgentHarness;
  readonly model: string;
  readonly effort: string;
};
