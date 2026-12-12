import {
  REVIEWER_ESCALATION_AND_CLOSURE,
  REVIEWER_RESTATEMENT_INSTRUCTIONS,
  WRITER_INPUT_POLICY,
  evidencePolicy,
  reviewerVerificationPolicy,
  storyScopePolicy,
  writerVerificationPolicy,
} from 'isagi-workflow-common-graphs';

const STORY_SCOPE = storyScopePolicy('architecture');

const PREDECESSOR_POLICY = `The current-state analysis has already been written and independently reviewed. Build on it rather than re-deriving it, look into the repository for what the architecture needs that it does not cover, and correct it where your work shows a substantive flaw.`;

const WRITER_VERIFICATION_POLICY = writerVerificationPolicy('architecture');

const REVIEWER_VERIFICATION_POLICY = reviewerVerificationPolicy('architecture');

const ARCHITECTURE_REVIEW_CONTRACT = `${STORY_SCOPE}

Review the artifact through each of these sections:

- **Contradictions:** Decisions or claims that conflict with the story, verified current-state facts, repository constraints, applicable engineering guidance, another architectural decision, or the architecture's own boundaries and flows. Distinguish repository facts from proposed design choices.
- **Important Simplifications:** A simpler architecture that preserves the same story outcomes with fewer new components, abstractions, boundaries, state owners, or integration paths. Prefer existing extension seams and one clear source of authority. Explain which outcomes and quality drivers the simpler design preserves.
- **Missing Architectural Decisions:** Unsettled ownership, responsibilities, dependency direction, major success or failure flows, state authority, compatibility or transition policy, quality drivers, risks, assumptions, or story traceability that would force program design to invent or revise the system shape.
- **Other Significant Issues:** Feasibility problems, circular dependencies, duplicated authority, design choices presented as repository facts, unresolved branches passed downstream, weak evidence, inappropriate scope, and conflicts with applicable engineering guidance that do not fit the sections above.

For every finding, assign one severity and order findings by severity within each section:

- **Blocker:** The architecture cannot satisfy the story, contradicts a verified constraint, is internally incoherent, or would force downstream program design to replace the system shape. It must be corrected before acceptance.
- **Concern:** The issue creates material complexity, ambiguity, weak rationale, a missing architectural decision, or an unmitigated risk. It should be corrected or resolved through an evidence-backed response.
- **Optional:** A worthwhile local improvement that does not affect whether program design can safely proceed.

Report a load-bearing fact that the artifact leaves unverified, or defers to implementation for confirmation, under **Missing Architectural Decisions** whenever a prototype or experiment could settle it now. State "None." under a section with no findings. Consolidate findings with the same root cause. Give every Blocker and Concern concrete evidence and a clear correction target. Optional findings may coexist with closure; Blockers and Concerns may not. Keep findings within the binding scope above; a departure from a suggestion recorded in the story is not by itself a defect.

Hold the artifact to the architecture boundary the skill defines. Treat absent program-level detail as a gap only when its absence leaves ownership, boundary semantics, major behavior, or the system shape unresolved. Report program-level detail or verification records the artifact carries under **Other Significant Issues** as material to move to program design or the evidence folder, rating it a Concern when it materially enlarges the artifact.`;

export function initialWriterPrompt(input: {
  readonly repositoryPath: string;
  readonly story: string;
  readonly currentStatePath: string;
  readonly artifactPath: string;
}): string {
  return `Design the target architecture for the supplied story and write the complete artifact at the requested path.

Repository: ${input.repositoryPath}
Story: ${input.story}
Current-state analysis: ${input.currentStatePath}
Architecture artifact path: ${input.artifactPath}

${STORY_SCOPE} ${PREDECESSOR_POLICY}

Work unattended and converge on one recommended system shape within the binding scope, kept at the architecture level and referencing the current-state analysis and the evidence folder rather than restating them. Finish with the architecture artifact ready for an independent review, making any unresolved user decision explicit. ${WRITER_INPUT_POLICY} ${WRITER_VERIFICATION_POLICY} ${evidencePolicy(input.artifactPath)}`;
}

export function reviewToWriterPrompt(review: string): string {
  return `Here is the review of the target architecture:

${review}

${STORY_SCOPE} ${PREDECESSOR_POLICY}

Evaluate every finding against the binding scope, current-state analysis, and repository evidence. Update the architecture artifact wherever the review improves its correctness, simplicity, coherence, or decision quality within that scope. Push back with concrete evidence and tradeoff reasoning when a finding is incorrect, expands the binding scope, treats a suggestion as a requirement, or would make the architecture worse. Finish with the artifacts ready for another independent review. ${WRITER_INPUT_POLICY} ${WRITER_VERIFICATION_POLICY}`;
}

export function retryWriterPrompt(): string {
  return `Resume the architecture work from the current conversation, worktree, and artifacts. Reassess the original request against their current state, including whether any commands or delegated work from the previous turn are still running or have now completed. Preserve completed work, finish the requested writing or revision, verify the artifact, and provide a completed response for review. ${WRITER_INPUT_POLICY}`;
}

export function initialReviewerPrompt(input: {
  readonly repositoryPath: string;
  readonly story: string;
  readonly currentStatePath: string;
  readonly artifactPath: string;
}): string {
  return `Independently review the target architecture from first principles.

Repository: ${input.repositoryPath}
Story: ${input.story}
Current-state analysis: ${input.currentStatePath}
Architecture artifact path: ${input.artifactPath}

Inspect the repository directly, and the current-state analysis wherever the architecture depends on it. Give concrete, actionable findings with retrievable evidence. Focus on whether the architecture is the simplest coherent system shape that satisfies the story and gives program design a stable boundary to elaborate. ${REVIEWER_VERIFICATION_POLICY} ${evidencePolicy(input.artifactPath)}

${ARCHITECTURE_REVIEW_CONTRACT}

${REVIEWER_ESCALATION_AND_CLOSURE}`;
}

export function writerToReviewerPrompt(writerResponse: string): string {
  return `Here is the architecture writer's response to your review:

${writerResponse}

Re-review the current architecture from first principles. Verify claimed corrections directly, adjudicate pushback on its merits, and review the full architecture for remaining or newly introduced issues. Drop each finding the writer's evidence resolves, and carry every unresolved finding forward. ${REVIEWER_VERIFICATION_POLICY}

${ARCHITECTURE_REVIEW_CONTRACT}

${REVIEWER_ESCALATION_AND_CLOSURE}`;
}

export function restateReviewPrompt(): string {
  return `${REVIEWER_RESTATEMENT_INSTRUCTIONS}

${ARCHITECTURE_REVIEW_CONTRACT}

${REVIEWER_ESCALATION_AND_CLOSURE}`;
}
