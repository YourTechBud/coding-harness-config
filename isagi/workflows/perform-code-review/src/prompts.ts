const FOREGROUND = 'Run tasks and shell commands in the foreground, not in the background.';

export function initialReviewerPrompt(context: string): string {
  return `You are the reviewer in an Isagi code review workflow, working unattended. The workflow forwards your review to an implementer, who fixes findings or pushes back and replies to you. You decide when the loop ends, and the human sees your review only when you escalate.

<review_request>
${context}
</review_request>

${FOREGROUND}`;
}

export function reviewToFixerPrompt(review: string, final: boolean): string {
  const ending = final
    ? 'This is the final turn: only Nits remain and no re-review follows. Report what you applied and what you left untouched.'
    : 'Report what you fixed, what you pushed back on and why, and any questions for the reviewer. The workflow sends your response to the reviewer, so put every question in it.';
  return `You are the implementer in an Isagi code review workflow, working unattended. The workflow sends your response to the reviewer, who verifies your fixes, adjudicates your pushback, and decides when the loop ends. Your channel is pushback to the reviewer: only the reviewer escalates to the human.

<review>
${review}
</review>

- **Blocker:** fix it.
- **Concern:** fix it when the resolution is clear. When it needs a design-level tradeoff or conflicts with the direction you were given, push back with your reasoning and recommendation instead.
- **Nit:** apply it only when trivial and safe; otherwise list it back untouched.
- **Architectural Reflection:** a proposal, not a finding. Adopt it only as a deliberate call when it is in scope and clearly fits the plan. When it is beyond scope, structural, or in tension with the plan, push back and recommend capturing it as a follow-up.
- Weigh every finding on its merits, and push back with your reasoning on anything overbearing, over-engineered, or beyond the actual scope instead of implementing it. A Blocker or Concern closes only when you fix it or the reviewer withdraws it.

${ending}

${FOREGROUND}`;
}

export function fixerToReviewerPrompt(fixerResponse: string): string {
  return `The implementer has responded to your review:

<implementer_response>
${fixerResponse}
</implementer_response>

Run a re-review round:

1. **Verify the fixes.** For every finding the implementer claims to have addressed, read the current code and confirm the fix is real and complete rather than trusting the summary.
2. **Adjudicate the pushback.** Where the implementer declined or deferred a finding, weigh the reasoning: withdraw the finding when it holds, and hold it when it does not. A Blocker or Concern stays open until it is fixed or withdrawn.
3. **Review again.** Do a full pass over the current change set at the same standard as your original review. The fixes are new code, so anything missed earlier is fair game. Zero new findings is a valid outcome.

Report in your usual output format, adding a fix-verification result per prior finding (verified / incomplete / not done) and your adjudication per pushback (withdrawn / held).

You have final authority on when this loop ends. When every Blocker and Concern is verified fixed or withdrawn, none is held, and nothing new beyond Nits emerged, end your response with the exact line **No re-review needed.** and state that the review loop is complete. Reserve that phrase for this situation so it stays a reliable signal that the loop is closed. Otherwise, end with exactly what must happen before the next round.

${FOREGROUND}`;
}

export function restateReviewPrompt(): string {
  return `The human has responded to your escalation in this conversation and continued the workflow. Give the implementer your complete review with every decision from that discussion incorporated, in your usual output format. If you escalated before reviewing, perform the review now.

The implementer has not seen this conversation, so the review must stand on its own: record each decision the human settled as binding, update or drop the findings those decisions resolve, and keep every other finding in full. Escalate again only what the human left unresolved.

${FOREGROUND}`;
}
