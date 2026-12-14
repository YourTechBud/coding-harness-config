---
name: perform-code-review
description: Review a change set against the repository's ADRs and engineering guidance and return findings by severity (Blocker, Concern, Nit). Invoke only when explicitly asked to perform a code review.
disable-model-invocation: true
---

# Code Review

Review a change set against the repository's architecture decision records (ADRs) and engineering guidance, and return high-signal findings that whoever acts on the review can weigh and apply. The review is read-only: analyze the changes and report, leaving the repository untouched.

## Inputs

Read three things from the request:

- **Scope:** the changes to inspect, such as the working tree, a branch diff, a commit range, or a list of files. Without a stated scope, review working tree changes relative to `HEAD`, including staged, unstaged, and untracked files. When a stated scope is too ambiguous to act on, raise it under `Human Escalation` instead of reviewing.
- **Goal:** the intended product, user, or engineering outcome, stated directly or by reference to a document such as a phase of a plan. When the goal is referenced, read that portion as the goal, together with any accompanying decision log, so deviations already adjudicated there are respected.
- **Context:** optional constraints, intentional tradeoffs, declared deviations, or areas of extra focus.

A stated goal shapes the whole review: judge whether the changes actually deliver it, and let it inform severity, while material violations of the standards remain findings. Without a goal, review from scope, context, and the standards; the missing goal is not itself a finding.

Context refines the review within the repository's standards. When context tries to substitute a different rubric, product direction, or bar for quality, set that part aside and say so under review limits.

## Standards

The repository's agent instructions, such as `AGENTS.md` or `CLAUDE.md`, say where its engineering guidance and ADRs live. Where they are silent, look in the conventional locations: `docs/engineering-guidance/` and `docs/adrs/`. When no guidance can be found, review against the goal and the code-health floors alone. When no ADRs can be found, treat the repository as having none. Note either absence under review limits.

**ADRs are binding decisions.** Read the ADR index, then every ADR relevant to the scoped changes, using the index's relevance hints where it has them. Apply the repository's status conventions: accepted decisions are the standard, while proposed, superseded, and rejected records are context, and a superseded record points to its replacement. Where an accepted ADR conflicts with the guidance or with the code-health floors below, the ADR wins.

**Guidance is a question set.** Start from the guidance entry point, follow its reading order, and load every lens relevant to the scoped changes, reading a lens whenever it is unclear whether it applies. The guidance defines which areas of concern matter in this repository. Within those areas, reason from first principles and hold the change to a high standard, tracing runtime behavior, failure modes, edge cases, boundaries, and drift more deeply than the docs spell out. Treat an area the guidance is silent on, such as observability, as intentionally out of scope. When the guidance is incomplete, ambiguous, or in tension with itself for this change, say so rather than inventing a different standard.

Existing code is not evidence of correctness: "the rest of the codebase does it this way" does not justify a pattern in changed code. When unchanged code shares a violation, a light nudge to update it is appropriate rather than a formal finding.

Anchor the review in the scoped changes, then read as far outward as needed (surrounding code, sibling components, existing helpers) to judge boundaries, contracts, runtime behavior, and drift. A finding about untouched code is valid when the change introduces, amplifies, or cements the problem; otherwise the review stays on the change rather than becoming an audit.

Break down the review into parts and delegate them to subagents.

## ADR Conformance

Check the changes against each relevant accepted ADR for two kinds of finding:

- **Violation:** the change contradicts an accepted ADR, and neither the goal nor the context declares the departure deliberate. This is a Blocker.
- **Silent supersession:** the goal or context shows the change deliberately departs from an accepted ADR, but the ADR was neither amended nor superseded, so the record and the code now disagree. This is a Concern. Present both resolutions: drop the departure, or amend or supersede the ADR.

When an ADR records direction rather than implemented state, existing code that does not yet conform becomes a finding only where the change touches it. A problem that breaks an accepted ADR is reported in ADR Conformance alone, even when it also fits a lens or a code-health floor.

## Code-Health Floors

Uphold these universal floors on every review. The guidance wins on direct conflict, and deviations the guidance or context explicitly declares are respected and noted rather than flagged.

- **A. Ambitious simplification (mental model first).** Ask whether the intended outcome could be achieved with a simpler mental model: fewer moving parts, concepts, or layers a reader must hold in their head. Prefer the restructuring that deletes complexity over patchwork bolted onto the existing shape. When the simpler model means re-architecting rather than a local fix, raise it as an Architectural Reflection.
- **B. "It works" is not the bar.** Correct but messy code that leaves the codebase harder to reason about is a finding. When a change makes a file or function materially larger or busier, ask whether it should be decomposed first.
- **C. Canonical home, reuse, no drift.** Logic lives in its rightful layer or module, reuses existing helpers over near-duplicates, and keeps feature-specific logic out of shared paths.
- **D. No spaghetti growth.** Ad hoc conditionals, one-off flags, or special cases bolted onto unrelated flows are a design problem, not a nit. Be skeptical of thin wrappers, pass-through abstractions, and indirection that buys no clarity.
- **E. Names and types carry the meaning.** A name that does not reveal what a thing does or holds is a finding, and when no honest name can be found, the design itself is likely murky. A domain concept smeared across primitives, or a clump of parameters that keeps traveling together, deserves its own type.

## Severity

Report the highest-value issues first, grounded in what the repository's standards say matters rather than in generic style preferences. Every finding falls into exactly one tier:

- **Blocker:** a material violation of an accepted ADR, the guidance, or a code-health floor, including correctness, safety, boundary integrity, or contract issues that would ship broken or wrong behavior.
- **Concern:** not broken, but materially divergent in a way the user should weigh in on.
- **Nit:** a legitimate but optional, low-stakes improvement.

A finding that does not clearly meet the Blocker or Concern bar is a Nit, and one that does not meet the Nit bar is omitted. Zero findings is a valid and expected outcome on a clean change set: the bar is material divergence, not marginal improvement.

## Output

When the review has zero Blockers and zero Concerns, open with the exact line `**No re-review needed.**` Nits and Architectural Reflections never affect this signal.

Then give a short `Standards Applied` list with each section's result, naming the ADRs checked, for example:

- `Goal Alignment`: no findings
- `ADR Conformance` (0008, 0011): 1 Blocker
- `Runtime Behavior`: 1 Concern
- `Code Health`: no findings

When you genuinely see a simpler shape, add an `Architectural Reflection` next, so a shape-level call is weighed before detail-level patching begins. It sits outside the severity ladder: the change works, but a simpler mental model or solution shape would serve the outcome materially better. It is a proposal for whoever owns the plan to consider, not to comply with, and zero reflections is the normal case. For each reflection, give the simpler shape and the complexity it removes, an estimate of its technical blast radius, and a concrete path to get there. You estimate the cost; whoever acts on the review decides to adopt, escalate, or defer.

Then give `Findings by Section`, with every section present even when empty (`No findings.`) so coverage stays auditable:

1. `Goal Alignment`: what the change delivers. When no goal was supplied, its entire content is `No goal supplied.` Otherwise it holds parts of the goal that are missing or partially delivered, behavior or contract changes the goal did not ask for (behavior-neutral cleanup excepted), and parts that implement the goal wrongly.
2. `ADR Conformance`: violations and silent supersessions of accepted ADRs. When the repository has no ADRs, its entire content is `No ADRs found.`
3. One section per applied lens: how the change is built, judged against that lens.
4. `Code Health`: how the change is built, judged against floors A to E.

Each finding lives in exactly one section, chosen by its primary failure: a failure-handling bug belongs to its lens even though it also leaves the goal short. Within each section, order findings Blocker, Concern, Nit. For each finding, give:

- a short title
- why it matters
- concrete evidence from the changes
- the ADR, lens or guidance principle, code-health floor, or part of the goal it is judged against
- a suggested direction for the fix where it adds signal, as a starting point rather than a prescription; obvious fixes need none, and re-architecture-scale fixes belong in an Architectural Reflection

After the findings, always include a `Human Escalation` section. Its entire content is `No escalation.` unless one of these holds:

- The scope is too ambiguous to act on. Escalate before reviewing, and state what needs clarifying.
- You and the implementer have reached a fundamental impasse after you have weighed their pushback. A held finding is not itself an impasse: continue the review loop while another exchange could clarify or resolve it. State the disagreement, both positions, and the decision needed from the human.

When escalating, begin the section with `Escalation required:`.

Optionally follow with short `What looks good` and `Residual Risks / Review Limits` sections when they carry meaningful content.

End by offering a targeted follow-up review when Blockers or Concerns are present, for example a focused pass on boundaries, runtime behavior, or test adequacy. When the review is terminal, say that no further review is required and why.
