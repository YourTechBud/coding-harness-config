export type WriterRoute = 'ready' | 'incomplete';
export type ReviewerRoute = 'complete' | 'revise' | 'human-decision';
export type ArtifactJudgment<Route> = { readonly outcome: Route; readonly reason: string };

export const WRITER_ROUTING_INSTRUCTIONS = `Return exactly one JSON object with exactly these fields:
{"outcome":"ready","reason":"The writing or revision is complete and ready for review."}

Apply this precedence:
1. Return "ready" when the artifact file exists and the writer reports completed writing or revisions for review, including an evidence-backed response that applies some findings and pushes back on others. Ready for review is separate from reviewer acceptance. Findings the reviewer can adjudicate, recorded uncertainty, and decisions the writer says need the user do not make a completed turn incomplete; the reviewer decides what to escalate to the user.
2. Return "incomplete" when the artifact file is missing or the writer reports unfinished writing, only intended future work, or no completed artifact turn. Explain what remains in reason.

Every outcome is valid on every invocation. Return a concise, nonempty reason and no confidence, commentary, markdown, or extra JSON fields.`;

export const REVIEWER_ROUTING_INSTRUCTIONS = `Return exactly one JSON object with exactly these fields:
{"outcome":"revise","reason":"The artifact needs corrections."}

Apply this precedence:
1. Return "human-decision" when the reviewer identifies a specific unresolved decision or input that requires the user before writing or acceptance can proceed, or explicitly escalates a fundamental impasse. Name the decision in reason. A required user decision takes precedence over closure language or a contradictory "No escalation." section. An ordinary disagreement or held finding that the agents can resolve is not a human decision.
2. Return "complete" when the reviewer explicitly closes the loop with "No re-review needed." and does not simultaneously report an open Blocker, Concern, or human decision. Optional findings may coexist with completion.
3. Return "revise" for every other response, including any Blocker or Concern the writer can address, incomplete corrections, held findings, new findings, ambiguous closure language, and requests for another review round.

Every outcome is valid on every invocation. Return a concise, nonempty reason and no confidence, commentary, markdown, or extra JSON fields.`;

export const REVIEWER_ESCALATION_AND_CLOSURE = `Always include a Human Escalation section. When a specific unresolved user decision or input blocks further writing or acceptance, explicitly state "Escalation required:", explain the decision, the recommendation, alternatives, and consequences. Escalate this decision even when you and the writer agree. Also escalate a fundamental impasse when repeated substantive disagreement is unlikely to be resolved by another exchange, explaining both positions. Otherwise state "No escalation." An ordinary disagreement or held finding the agents can resolve is not an escalation.

When no Blocker, Concern, or blocking human decision remains, end with the exact line: No re-review needed.`;

export const WRITER_INPUT_POLICY = `When a specific user decision or input blocks further writing or acceptance, preserve the completed work and clearly state the decision needed, your recommendation, alternatives, and consequences. Distinguish this blocking decision from nonblocking uncertainty and findings the reviewer can adjudicate. Keep scope decisions with the user.`;

// One evidence folder per story, beside its design artifacts, shared by every design phase and its reviewers.
export function evidenceDirectoryFor(artifactPath: string): string {
  const separator = artifactPath.lastIndexOf('/');
  return `${separator < 0 ? '.' : artifactPath.slice(0, separator)}/evidence`;
}

export function evidencePolicy(artifactPath: string): string {
  const directory = evidenceDirectoryFor(artifactPath);
  return `Keep the evidence behind this story's design in ${directory}, a folder shared by every design phase and its reviewers: probe scripts, captures, experiment output, and anything else a claim rests on. Keep captures there rather than in temporary locations. Index them in ${directory}/README.md with what each establishes, the limits of what was exercised to establish it, how it was established (for example read from code or type declarations, observed in a run that spent no model tokens, or observed in a run that did), how it was produced, and who produced it. Build on the evidence already in the folder, and add what you produce. Cite evidence items from the artifact rather than recording verification logs in it.`;
}

// Shared by the design phases that build on a reviewed predecessor: binding scope, writer verification, and reviewer verification.
export function storyScopePolicy(design: string): string {
  return `The story defines the bounded scope through its acceptance criteria, provided contracts, and explicitly agreed design decisions. Treat other approaches it records, such as initial thinking or plans, as strong starting suggestions rather than requirements. Prefer the simplest ${design} that fulfills that scope, revising a suggested approach when a simpler one meets it, and keep behavior and edge-case coverage to what the scope requires. Surface any needed scope change as a decision for the user rather than adopting it unattended.`;
}

export function writerVerificationPolicy(subject: string): string {
  return `Settle every factual question the ${subject} depends on before handing it over, so none is left to confirm during implementation or the walkthrough. Where it rests on behavior you have not verified, such as how a harness, library, framework, platform, or external tool actually behaves, or on one of several readings of the evidence, dispatch sub-agents to resolve it empirically through targeted prototypes, captures, experiments, or source inspection, and wait for them to finish before you respond. Keep prototypes outside the repository's tracked code. A question evidence cannot settle, such as a tradeoff or a scope choice, belongs to the user as an explicit decision.`;
}

export function reviewerVerificationPolicy(subject: string): string {
  return `Test the load-bearing claims yourself rather than taking the writer's evidence at face value. Wherever a claim the ${subject} depends on is unverified, weakly evidenced, or likely to behave differently in practice, dispatch sub-agents to run your own prototypes, captures, or experiments, wait for them to finish, and base findings on what they show.`;
}

export const REVIEWER_RESTATEMENT_INSTRUCTIONS = `The user has responded to your escalation in this conversation. Restate your complete review for the writer with every decision and piece of feedback from that discussion incorporated. The writer has not seen this conversation, so the restated review must stand on its own: record each decision the user settled as binding, update or drop the findings those decisions resolve, and keep every other finding in full. The artifact does not yet reflect these decisions, so keep a finding open wherever the writer still has to apply one. Escalate again only a decision the user left unresolved.`;

export function parseWriterRoute(output: string): ArtifactJudgment<WriterRoute> {
  return parseJudgment(output, ['ready', 'incomplete'] as const, 'writer');
}

export function parseReviewerRoute(output: string): ArtifactJudgment<ReviewerRoute> {
  return parseJudgment(output, ['complete', 'revise', 'human-decision'] as const, 'reviewer');
}

function parseJudgment<const Route extends string>(output: string, allowed: readonly Route[], label: string): ArtifactJudgment<Route> {
  const first = output.indexOf('{');
  const last = output.lastIndexOf('}');
  if (first < 0 || last < first) throw new Error('Judgment output did not contain a JSON object.');
  const value: unknown = JSON.parse(output.slice(first, last + 1));
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`${label} judgment must be a JSON object.`);
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record);
  if (keys.length !== 2 || !keys.includes('outcome') || !keys.includes('reason')) throw new Error(`${label} judgment must contain exactly two fields: outcome and reason.`);
  if (typeof record.outcome !== 'string' || !allowed.includes(record.outcome as Route)) throw new Error(`${label} judgment outcome must be one of: ${allowed.join(', ')}.`);
  if (typeof record.reason !== 'string' || record.reason.trim().length === 0) throw new Error(`${label} judgment reason must be nonempty text.`);
  return { outcome: record.outcome as Route, reason: record.reason.trim() };
}
