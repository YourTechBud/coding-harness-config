import { REVIEWER_ESCALATION_AND_CLOSURE, REVIEWER_RESTATEMENT_INSTRUCTIONS, WRITER_INPUT_POLICY } from 'isagi-workflow-common-graphs';

export const PROMPT_FOOTER =
  "Do not run any tasks/shell commands in the background, but you are allowed to run tasks and shell commands in the foreground.";

const WRITER_VERIFICATION_POLICY = `Settle every uncertainty the architecture depends on before handing it over, so that no factual question is left to be confirmed during implementation or the walkthrough. Wherever the design rests on behavior you have not verified, such as how a harness, library, framework, platform, or external tool actually behaves, or which of several readings of the evidence holds, dispatch sub-agents to resolve it empirically through targeted prototypes, captures, experiments, or source inspection, and wait for them to finish before you respond. Keep prototypes outside the repository's tracked code. Fold each result into the design and record what it established and how it was checked, so the reviewer can reproduce it. A question that evidence cannot settle, such as a tradeoff or a scope choice, belongs to the user as an explicit decision.`;

const REVIEWER_VERIFICATION_POLICY = `Test the load-bearing claims yourself rather than accepting the writer's evidence at face value. Dispatch sub-agents to run your own prototypes, captures, or experiments wherever a claim the architecture depends on is unverified, weakly evidenced, or likely to behave differently in practice, and wait for them to finish before you respond. Base findings on what those checks show.`;

const DESIGN_SCOPE = `The story defines the bounded scope through its acceptance criteria, provided contracts, and explicitly agreed design decisions. Treat initial thinking, plans, and other suggested approaches recorded in the story as strong starting suggestions rather than requirements, except where they record those binding commitments. Treat the current-state analysis as completed predecessor work to build on, correcting substantive factual flaws when necessary. Ground factual constraints in repository evidence. Prefer the simplest architecture that fulfills the binding scope; revise suggested approaches when a simpler one meets it. Keep behavior and edge-case coverage to what that scope requires. Surface any needed scope change as a decision for the user rather than adopting it unattended.`;

const ARCHITECTURE_REVIEW_CONTRACT = `${DESIGN_SCOPE}

Review the artifact through each of these sections:

- **Contradictions:** Decisions or claims that conflict with the story, verified current-state facts, repository constraints, applicable engineering guidance, another architectural decision, or the architecture's own boundaries and flows. Distinguish repository facts from proposed design choices.
- **Important Simplifications:** A simpler architecture that preserves the same story outcomes with fewer new components, abstractions, boundaries, state owners, or integration paths. Prefer existing extension seams and one clear source of authority. Explain which outcomes and quality drivers the simpler design preserves.
- **Missing Architectural Decisions:** Unsettled ownership, responsibilities, dependency direction, major success or failure flows, state authority, compatibility or transition policy, quality drivers, risks, assumptions, or story traceability that would force program design to invent or revise the system shape.
- **Other Significant Issues:** Feasibility problems, circular dependencies, duplicated authority, design choices presented as repository facts, unresolved branches passed downstream, weak evidence, inappropriate scope, and conflicts with applicable engineering guidance that do not fit the sections above.

For every finding, assign one severity and order findings by severity within each section:

- **Blocker:** The architecture cannot satisfy the story, contradicts a verified constraint, is internally incoherent, or would force downstream program design to replace the system shape. It must be corrected before acceptance.
- **Concern:** The issue creates material complexity, ambiguity, weak rationale, a missing architectural decision, or an unmitigated risk. It should be corrected or resolved through an evidence-backed response.
- **Optional:** A worthwhile local improvement that does not affect whether program design can safely proceed.

Report a load-bearing fact that the artifact leaves unverified, or defers to implementation for confirmation, under **Missing Architectural Decisions** whenever a prototype or experiment could settle it now. State "None." under a section with no findings. Consolidate findings with the same root cause. Give every Blocker and Concern concrete evidence and a clear correction target. Optional findings may coexist with closure; Blockers and Concerns may not. Keep findings within the binding scope above. A departure from an initial suggestion recorded in the story alone is not a defect.

Keep the review at the architecture boundary. Do not treat absent exact API signatures or routes, schema fields, concrete types, validation rules, detailed state machines, error taxonomies, algorithms, pseudocode, transaction or retry mechanics, or component-level collaboration as gaps unless their absence leaves ownership, boundary semantics, major behavior, or the system shape unresolved.`;

export function initialWriterPrompt(input: {
  readonly repositoryPath: string;
  readonly story: string;
  readonly currentStatePath: string;
  readonly artifactPath: string;
}): string {
  return withPromptFooter(`Design the target architecture for the supplied story and write the complete artifact at the requested path.

Repository: ${input.repositoryPath}
Story: ${input.story}
Current-state analysis: ${input.currentStatePath}
Architecture artifact path: ${input.artifactPath}

${DESIGN_SCOPE}

Work unattended. Preserve the story, use the current-state analysis and repository as evidence, and converge on one recommended system shape within the binding scope. Finish with the architecture artifact ready for an independent review, making any unresolved user decision explicit. ${WRITER_INPUT_POLICY} ${WRITER_VERIFICATION_POLICY} If architecture work exposes a substantive flaw in the current-state analysis, correct that predecessor artifact and keep both artifacts coherent.`);
}

export function reviewToWriterPrompt(review: string): string {
  return withPromptFooter(`Here is the review of the target architecture:

${review}

${DESIGN_SCOPE}

Evaluate every finding against the binding scope, current-state analysis, and repository evidence. Update the architecture artifact wherever the review improves its correctness, simplicity, coherence, or decision quality within that scope. Correct the current-state artifact only when resolving a substantive predecessor flaw. Push back with concrete evidence and tradeoff reasoning when a finding is incorrect, expands the binding scope, treats a suggestion as a requirement, or would make the architecture worse. Finish with the artifacts ready for another independent review. ${WRITER_INPUT_POLICY} ${WRITER_VERIFICATION_POLICY}`);
}

export function retryWriterPrompt(): string {
  return withPromptFooter(
    `Resume the architecture work from the current conversation, worktree, and artifacts. Reassess the original request against their current state, including whether any commands or delegated work from the previous turn are still running or have now completed. Preserve completed work, finish the requested writing or revision, verify the artifact, and provide a completed response for review. ${WRITER_INPUT_POLICY}`,
  );
}

export function initialReviewerPrompt(input: {
  readonly repositoryPath: string;
  readonly story: string;
  readonly currentStatePath: string;
  readonly artifactPath: string;
}): string {
  return withPromptFooter(`Independently review the target architecture from first principles.

Repository: ${input.repositoryPath}
Story: ${input.story}
Current-state analysis: ${input.currentStatePath}
Architecture artifact path: ${input.artifactPath}

Inspect the repository and predecessor artifact directly. Give concrete, actionable findings with retrievable evidence. Focus on whether the architecture is the simplest coherent system shape that satisfies the story and gives program design a stable boundary to elaborate. ${REVIEWER_VERIFICATION_POLICY}

${ARCHITECTURE_REVIEW_CONTRACT}

${REVIEWER_ESCALATION_AND_CLOSURE}`);
}

export function writerToReviewerPrompt(writerResponse: string): string {
  return withPromptFooter(`Here is the architecture writer's response to your review:

${writerResponse}

Re-review the current architecture from first principles. Verify claimed corrections directly, adjudicate pushback on its merits, inspect the current-state analysis wherever the architecture depends on it, and review the full architecture for remaining or newly introduced issues. Do not preserve a finding when the writer's evidence resolves it, and do not silently drop an unresolved finding. ${REVIEWER_VERIFICATION_POLICY}

${ARCHITECTURE_REVIEW_CONTRACT}

${REVIEWER_ESCALATION_AND_CLOSURE}`);
}

export function restateReviewPrompt(): string {
  return withPromptFooter(`${REVIEWER_RESTATEMENT_INSTRUCTIONS}

${ARCHITECTURE_REVIEW_CONTRACT}

${REVIEWER_ESCALATION_AND_CLOSURE}`);
}

export function withPromptFooter(body: string): string {
  return `${body}\n\n${PROMPT_FOOTER}`;
}
