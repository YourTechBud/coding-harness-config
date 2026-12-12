import {
  REVIEWER_ESCALATION_AND_CLOSURE,
  REVIEWER_RESTATEMENT_INSTRUCTIONS,
  WRITER_INPUT_POLICY,
  evidencePolicy,
  reviewerVerificationPolicy,
  storyScopePolicy,
  writerVerificationPolicy,
} from 'isagi-workflow-common-graphs';

const STORY_SCOPE = storyScopePolicy('program design within the completed architecture');

const PREDECESSOR_POLICY = `The current-state analysis and architecture have already been written and independently reviewed, and the architecture is the system shape to elaborate rather than a suggestion to redesign. Build on both rather than restating or re-deriving them, look into the repository for what the program design needs that they do not cover, and correct either one where your work shows a substantive flaw.`;

const WRITER_VERIFICATION_POLICY = writerVerificationPolicy('program design');

const REVIEWER_VERIFICATION_POLICY = reviewerVerificationPolicy('program design');

const PROGRAM_REVIEW_CONTRACT = `${STORY_SCOPE}

Review the artifact through each of these sections:

- **Contradictions:** Decisions or claims that conflict with the story, verified repository behavior or framework constraints, the architecture's system shape and decisions, or another contract, representation, invariant, flow, or decision in the program design. Distinguish repository facts, inherited architecture decisions, and proposed program-design choices.
- **Important Simplifications:** A simpler program design that preserves the binding scope and required behavior with fewer modules, abstractions, cross-module contracts, representations, transformations, state copies, control-flow branches, or special cases. Prefer an existing code seam when it already supports the requirement. Explain what the simplification preserves; removing necessary precision is not a simplification.
- **Missing Program Decisions:** Missing or materially ambiguous decisions, judged against the skill's artifact contract, that would force implementation planning to invent a consequential contract, representation, behavior, or code structure. Require only what materially shapes this story.
- **Other Significant Issues:** Feasibility problems, weak evidence, circular dependencies, duplicated authority, leaky abstractions, design choices presented as repository facts, inappropriate scope, material operability or quality concerns, predecessor flaws that prevent coherence, and conflicts with applicable engineering guidance that do not fit the sections above.

For every finding, assign one severity and order findings by severity within each section:

- **Blocker:** Implementation cannot proceed faithfully without replacing or inventing a consequential decision, or the design contradicts a verified constraint, cannot satisfy the binding scope, or is internally incoherent. It must be corrected before acceptance.
- **Concern:** The issue creates material ambiguity, unnecessary complexity, weak rationale, incomplete consequential behavior, reduced testability, or an unmitigated risk. It should be corrected or resolved through an evidence-backed response.
- **Optional:** A worthwhile local improvement that does not affect whether implementation planning can safely proceed.

Report a load-bearing fact that the artifact leaves unverified, or defers to implementation for confirmation, under **Missing Program Decisions** whenever a prototype or experiment could settle it now. State "None." under a section with no findings. Consolidate findings with the same root cause. Give every Blocker and Concern concrete evidence and a clear correction target, identifying the predecessor artifact when the target is one. Optional findings may coexist with closure; Blockers and Concerns may not. Keep findings within the binding scope above; a departure from a suggestion recorded in the story is not by itself a defect.

Hold the artifact to the program-design boundary the skill defines, leaving to implementation planning what the skill assigns there. Report restated predecessor content, copied reference material such as styles or fixtures, complete function bodies, and implementation sequencing under **Other Significant Issues** as material to reference or leave downstream, rating it a Concern when it materially enlarges the artifact.

Assess the current artifact set as it stands, inspecting the architecture and current-state analysis wherever the program design depends on them, rather than reconstructing changes between review rounds or auditing the predecessors beyond what the design requires.`;

export function initialWriterPrompt(input: {
  readonly repositoryPath: string;
  readonly story: string;
  readonly currentStatePath: string;
  readonly architecturePath: string;
  readonly artifactPath: string;
}): string {
  return `Design the program for the supplied story and write the complete artifact at the requested path.

Repository: ${input.repositoryPath}
Story: ${input.story}
Current-state analysis: ${input.currentStatePath}
Architecture: ${input.architecturePath}
Program-design artifact path: ${input.artifactPath}

${STORY_SCOPE} ${PREDECESSOR_POLICY}

Work unattended and converge on one simple, maintainable program design with enough precision to implement the binding scope, referencing the predecessor artifacts, the story's reference material, and the evidence folder rather than restating them. Finish with the artifact ready for an independent review, making any unresolved user decision explicit. ${WRITER_INPUT_POLICY} ${WRITER_VERIFICATION_POLICY} ${evidencePolicy(input.artifactPath)}`;
}

export function reviewToWriterPrompt(review: string): string {
  return `Here is the review of the program design:

${review}

${STORY_SCOPE} ${PREDECESSOR_POLICY}

Evaluate every finding against the story's binding scope, the predecessor artifacts, and repository evidence. Update the program-design artifact wherever the review improves its correctness, simplicity, coherence, or decision quality within that scope. Push back with concrete evidence and tradeoff reasoning when a finding is incorrect, expands the binding scope, treats a suggestion as a requirement, or would make the design worse. Finish with the current artifact set ready for another independent review. ${WRITER_INPUT_POLICY} ${WRITER_VERIFICATION_POLICY}`;
}

export function retryWriterPrompt(): string {
  return `Resume the program-design work from the current conversation, worktree, and artifacts. Reassess the original request against their current state, including whether any commands or delegated work from the previous turn are still running or have now completed. Preserve completed work, finish the requested writing or revision, verify the artifact, and provide a completed response for review. ${WRITER_INPUT_POLICY}`;
}

export function initialReviewerPrompt(input: {
  readonly repositoryPath: string;
  readonly story: string;
  readonly currentStatePath: string;
  readonly architecturePath: string;
  readonly artifactPath: string;
}): string {
  return `Independently review the program design from first principles.

Repository: ${input.repositoryPath}
Story: ${input.story}
Current-state analysis: ${input.currentStatePath}
Architecture: ${input.architecturePath}
Program-design artifact path: ${input.artifactPath}

Inspect the repository and current artifacts directly. Give concrete, actionable findings with retrievable evidence. Focus on whether this is the simplest exact, coherent program design that fulfills the binding scope and gives implementation planning a stable design to organize within the completed architecture. ${REVIEWER_VERIFICATION_POLICY} ${evidencePolicy(input.artifactPath)}

${PROGRAM_REVIEW_CONTRACT}

${REVIEWER_ESCALATION_AND_CLOSURE}`;
}

export function writerToReviewerPrompt(writerResponse: string): string {
  return `Here is the program-design writer's response to your review:

${writerResponse}

Re-review the current program design from first principles. Reread the current artifacts, verify claimed corrections directly, adjudicate pushback on its merits, and review the full design for remaining or newly introduced issues. Drop each finding the writer's evidence resolves, and carry every unresolved finding forward. ${REVIEWER_VERIFICATION_POLICY}

${PROGRAM_REVIEW_CONTRACT}

${REVIEWER_ESCALATION_AND_CLOSURE}`;
}

export function restateReviewPrompt(): string {
  return `${REVIEWER_RESTATEMENT_INSTRUCTIONS}

${PROGRAM_REVIEW_CONTRACT}

${REVIEWER_ESCALATION_AND_CLOSURE}`;
}
