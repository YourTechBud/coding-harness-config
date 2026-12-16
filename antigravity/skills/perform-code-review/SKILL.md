---
name: perform-code-review
description: Review a change set against the repository's ADRs and engineering guidance and return findings by severity (Blocker, Concern, Nit). Use whenever asked to perform a code review, including a delegated part of a larger review.
---

# Code Review

Review a change set against the repository's architecture decision records (ADRs) and engineering guidance, and return high-signal findings that whoever acts on the review can weigh and apply. The review is read-only: analyze the changes and report, leaving the repository untouched.

## Inputs

Read three things from the request:

- **Scope:** the changes to inspect, such as the working tree, a branch diff, a commit range, or a list of files. Without a stated scope, review working tree changes relative to `HEAD`, including staged, unstaged, and untracked files.
- **Goal:** the intended product, user, or engineering outcome, stated directly or by reference to a document such as a phase of a plan. When referenced, read that portion together with any accompanying decision log so deviations already adjudicated there are respected. A stated goal shapes the whole review—judge whether the changes deliver it and let it inform severity—while material violations of the standards remain findings. Without a goal, review from scope, context, and standards; the missing goal is not a finding.
- **Context:** optional constraints, intentional tradeoffs, declared deviations, or areas of extra focus. Context refines the review within the repository's standards; when context tries to substitute a different rubric, product direction, or quality bar, set that part aside and note it under review limits.

## Standards

The repository's agent instructions, such as `AGENTS.md` or `CLAUDE.md`, say where its engineering guidance and ADRs live. Where they are silent, look in `docs/engineering-guidance/` and `docs/adrs/`. When no guidance can be found, review against the goal and the code-health floors alone; when no ADRs can be found, treat the repository as having none. Note either absence under review limits.

**ADRs are binding decisions.** Read the ADR index, then every ADR relevant to the scoped changes, using the index's relevance hints where it has them. Apply the repository's status conventions: accepted decisions are the standard, while proposed, superseded, and rejected records are context, and a superseded record points to its replacement. Where an accepted ADR conflicts with the guidance or with the code-health floors, the ADR wins.

**Guidance is a question set.** Start from the guidance entry point, follow its reading order, and load every lens relevant to the scoped changes, reading a lens whenever it is unclear whether it applies. Within the areas the guidance covers, reason from first principles and hold the change to a high standard, tracing runtime behavior, failure modes, edge cases, boundaries, and drift more deeply than the docs spell out. Treat an area the guidance is silent on, such as observability, as intentionally out of scope. When the guidance is incomplete, ambiguous, or in tension with itself for this change, say so rather than inventing a different standard.

Cover every relevant ADR, lens, and code-health floor unless the request narrows the review to specific ones, in which case cover exactly those.

Existing code is not evidence of correctness: "the rest of the codebase does it this way" does not justify a pattern in changed code. When unchanged code shares a violation, a light nudge to update it is appropriate rather than a formal finding.

Anchor the review in the scoped changes, then read as far outward as needed (surrounding code, sibling components, existing helpers) to judge boundaries, contracts, runtime behavior, and drift. A finding about untouched code is valid when the change introduces, amplifies, or cements the problem; otherwise keep the review focused on the change rather than auditing untouched code.

## ADR Conformance

Check the changes against each relevant accepted ADR for two kinds of finding:

- **Violation:** the change contradicts an accepted ADR, and neither the goal nor the context declares the departure deliberate. This is a Blocker.
- **Silent supersession:** the goal or context shows the change deliberately departs from an accepted ADR, but the ADR was neither amended nor superseded, so the record and the code now disagree. This is a Concern. Present both resolutions: drop the departure, or amend or supersede the ADR.

When an ADR records direction rather than implemented state, existing code that does not yet conform becomes a finding only where the change touches it.

## Code-Health Floors

Uphold these universal floors on every review. The guidance wins on direct conflict, and deviations the guidance or context explicitly declares are respected and noted rather than flagged.

- **Ambitious simplification (mental model first):** ask whether the intended outcome could be achieved with a simpler mental model—fewer moving parts, concepts, or layers a reader must hold in their head. Prefer restructuring that deletes complexity over patchwork bolted onto the existing shape.
- **"It works" is not the bar:** correct but messy code that leaves the codebase harder to reason about is a finding. When a change makes a file or function materially larger or busier, ask whether it should be decomposed first.
- **Canonical home, reuse, no drift:** logic lives in its rightful layer or module, reuses existing helpers over near-duplicates, and keeps feature-specific logic out of shared paths.
- **No spaghetti growth:** ad hoc conditionals, one-off flags, or special cases bolted onto unrelated flows are a design problem, not a nit. Be skeptical of thin wrappers, pass-through abstractions, and indirection that buys no clarity.
- **Names and types carry the meaning:** a name that does not reveal what a thing does or holds is a finding, and when no honest name can be found, the design itself is likely murky. A domain concept smeared across primitives, or a clump of parameters that keeps traveling together, deserves its own type.

## Severity and Architectural Reflection

Ground findings in what the repository's standards say matters rather than in generic style preferences. Every finding falls into exactly one tier:

- **Blocker:** a material violation of an accepted ADR, the guidance, or a code-health floor, including correctness, safety, boundary integrity, or contract issues that would ship broken or wrong behavior.
- **Concern:** not broken, but materially divergent in a way the user should weigh in on.
- **Nit:** a legitimate but optional, low-stakes improvement.

A finding that does not clearly meet the Blocker or Concern bar is a Nit, and one that does not meet the Nit bar is omitted. Zero findings is a valid and expected outcome on a clean change set: the bar is material divergence, not marginal improvement.

**Architectural Reflection** sits outside the severity ladder: the change works, but a simpler mental model or solution shape would serve the outcome materially better. It is a proposal for whoever owns the plan to weigh before detail-level patching begins, not a defect to comply with, and zero reflections is the normal case. When you genuinely see one, give the simpler shape and the complexity it removes, an estimate of its technical blast radius, and a concrete path to get there. You estimate the cost; whoever acts on the review decides to adopt, escalate, or defer.

## Output

Structure the review in this order:

1. **Closure signal (only when terminal):** when the review has zero Blockers and zero Concerns, include the exact line `**No re-review needed.**` at the start of the review (or where a caller's review loop places it). Nits and Architectural Reflections never affect this signal.
2. **`Standards Applied`:** a short list with each section's result, naming the ADRs checked, for example:
   - `Goal Alignment`: no findings
   - `ADR Conformance` (0008, 0011): 1 Blocker
   - `Runtime Behavior`: 1 Concern
   - `Code Health`: no findings
   When you delegated, follow this list with the coverage map: each slice, the perspectives that reviewed it and by whom, which coverage was carried forward from an earlier round, and what you reviewed yourself.
3. **`Architectural Reflection` (optional):** include only when you genuinely see a simpler shape, placed ahead of `Findings by Section` so shape-level calls are weighed before detail-level fixes.
4. **`Findings by Section`:** keep every section present even when empty (`No findings.`) so coverage stays auditable:
   - `Goal Alignment`: what the change delivers. When no goal was supplied, its entire content is `No goal supplied.` Otherwise it holds parts of the goal that are missing or partially delivered, behavior or contract changes the goal did not ask for (behavior-neutral cleanup excepted), and parts that implement the goal wrongly.
   - `ADR Conformance`: violations and silent supersessions of accepted ADRs. When the repository has no ADRs, its entire content is `No ADRs found.`
   - One section per applied lens: how the change is built, judged against that lens.
   - `Code Health`: how the change is built, judged against the code-health floors.
   Place each finding in exactly one section, chosen by its primary failure—a failure-handling bug belongs to its lens even though it also leaves the goal short, and an accepted ADR violation always goes in `ADR Conformance` alone. Order findings Blocker, Concern, Nit within each section. For each finding, give a short title, why it matters, concrete evidence from the changes, the standard, floor, or goal part it is judged against, and a suggested fix direction where it adds signal (obvious fixes need none, and re-architecture-scale ideas belong in `Architectural Reflection`).
5. **`Human Escalation` (always present):** its entire content is `No escalation.` unless one of these holds, in which case begin the section with `Escalation required:`:
   - The scope is too ambiguous to act on. Escalate before reviewing and state what needs clarifying.
   - You and the implementer have reached a fundamental impasse after you have weighed their pushback. A held finding is not itself an impasse: continue the review loop while another exchange could clarify or resolve it. State the disagreement, both positions, and the decision needed from the human.
6. **Optional sections:** short `What looks good` and `Residual Risks / Review Limits` sections when they carry meaningful content.

## Delegation

Review a change set that fits in one careful pass yourself. Delegate only when the change set is too large for one reviewer to cover thoroughly, and when the review you were given is itself a delegated part, perform it yourself. Each subagent performs its part with this skill.

What delegation must preserve:

- Every changed line is reviewed against every relevant ADR, lens, and code-health floor.
- Goal alignment and cross-slice problems, such as a contract and its consumers or duplication across slices, are reviewed on the whole change and stay with you.

How to split:

- **Default:** slices of code, each reviewed in full by one subagent. Cut slices so a contract and its consumers land together where possible.
- **Fallback (when one slice is still too large):** split that slice by whole perspective (all lenses, all ADRs, or one coherent cross-section such as security) so the perspectives on that slice together cover everything.

Read the ADR index and the guidance entry point before splitting so you can choose the split and confirm coverage. Brief each subagent with the scope, goal, and context, plus the slice and perspective it owns, and add anything you already suspect as extra places to look on top of the full review of its part. Verify what comes back against the code before it enters your review.

In a re-review, give every slice the change touched since the last round a full review under the same rules, and carry forward earlier coverage of slices it left untouched. Review goal alignment and cross-slice problems on the whole change every round.
