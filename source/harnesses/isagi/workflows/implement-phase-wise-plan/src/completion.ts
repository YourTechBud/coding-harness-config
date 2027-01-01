export function completionReportPrompt(input: {
  readonly phaseNumber: number;
  readonly phaseCount: number;
  readonly entryPlanPath: string;
  readonly checkpoint: 'before-review' | 'after-review';
  readonly autoReview: boolean;
}): string {
  const phase = `phase ${input.phaseNumber} of ${input.phaseCount} in ${input.entryPlanPath}`;
  if (input.checkpoint === 'before-review') {
    const nextStep = input.autoReview
      ? 'before human verification and automatic review'
      : 'before human approval and optional commit (automatic review is disabled for this run)';
    return `The workflow is checking ${phase} ${nextStep}.

Check the entire agreed phase scope against what has actually been completed, rather than only your latest implementation work.

Return two distinct sections:

## Anything left in the phase

Describe concrete unfinished work in the current phase apart from human verification, and decisions that block completion. Include your current understanding and the necessary questions for the planner. Keep non-blocking questions, optional improvements, and assigned later-phase obligations separate from remaining phase work.

If nothing remains, explicitly state that the phase's implementation is complete.

## Anything the human needs to verify

List any explicitly required human verification that remains outstanding, including previously identified checks that have not been completed. Explain what the human needs to check and the expected result. Any required human verification will happen before automatic review, if review is enabled.

If none remains, explicitly state that no required human verification is outstanding. Distinguish optional suggestions from required checks.

This turn is for reporting only; do not implement changes. You are running unattended, so include questions in your response rather than waiting for answers. Any question or request for planner confirmation returns to the planner before human verification or review, including non-blocking questions. Caveats that request no planner response can remain in the handoff without reopening the phase.`;
  }
  return `Automatic review has completed. The workflow is checking ${phase} before optional commit.

Report the status of the entire agreed phase scope, including changes made during review, using the verification evidence already gathered. Repeat checks only when changes or unresolved failures make that evidence stale. This checkpoint is not a fresh open-ended audit.

## Anything left in the phase

Describe concrete unfinished work in the current phase and decisions that block completion. Keep non-blocking questions, optional improvements, and assigned later-phase obligations in the handoff rather than treating them as unfinished phase work.

If nothing remains, explicitly state that the phase's implementation is complete.

This turn is for reporting only; do not implement changes. You are running unattended, so include questions in your response rather than waiting for answers. Any question or request for planner confirmation returns to the planner, including non-blocking questions. Caveats that request no planner response can remain in the handoff without reopening the phase.`;
}
