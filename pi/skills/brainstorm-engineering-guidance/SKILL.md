---
name: brainstorm-engineering-guidance
description: Brainstorm and write repository-specific engineering guidance, including UX, refactoring, observability, and review priorities. Invoke only when explicitly asked to work on engineering guidance.
disable-model-invocation: true
---

# Engineering Guidance

Help the user converge on a small, durable set of engineering guidance docs for this repository, then write them when asked. The user's intent is the spine of the conversation; the seed knowledge below exists so the two of you do not rediscover it from scratch.

Explore the repository and its existing docs before proposing anything. The repository's agent instructions, such as `AGENTS.md` or `CLAUDE.md`, usually say where its guidance and ADRs live; `docs/engineering-guidance/` and `docs/adrs/` are the conventional locations. When guidance already exists, build on it rather than re-deriving it.

## Seed Knowledge

Draw on these aggressively as inspiration, adapting, tightening, or omitting them to fit the repository.

Principles:

- optimize for future change
- preserve boundaries
- prefer deep modules over shallow fragmentation
- keep surfaces legible and signal-rich
- prefer local reasoning
- make contracts explicit
- look for shared components, functions, or modules that would reduce behavioral, visual, or logic drift without weakening readability, boundaries, or local reasoning
- keep behavior honest and visible
- concentrate complexity intentionally
- match verification to risk
- favor navigability
- review failure semantics and graceful degradation
- review diagnosability and runtime visibility
- treat end-user experience as a first-class engineering concern when changes affect product behavior
- make completed work easy for humans to review and trust
- prefer clean internal interfaces over compatibility shims when callers can be migrated safely
- preserve compatibility deliberately at real user, data, integration, public API, or deployment boundaries
- set logging and observability expectations from the repository's risk and runtime needs
- review trust boundaries and privilege exposure lightly
- scrutinize new package dependencies lightly

Lenses:

- architecture, modules, and boundaries
- modularity, reuse, and drift prevention
- state, effects, and runtime behavior
- user experience and product behavior
- refactoring, interface evolution, and backward compatibility
- logging, observability, and diagnosability
- reviewability and confidence-building artifacts

Structure: a `README.md` entry point with a reading order, a principles doc, a how-to-use doc, and one or more lens docs.

## What Good Guidance Looks Like

- It is non-prescriptive, question-driven, and maintainable.
- Durable engineering principles stay separate from repository-specific nuance, and binding architectural decisions live in ADRs that the guidance points to rather than restates.
- The system stays small and coherent rather than becoming a manual, and the conversation is explicit about what it excludes to avoid bloat.
- Each lens calibrates its own severity ladder so the code review can categorize findings consistently:
  - `Blocker`: material divergence from guidance; must fix, and triggers a re-review after the fix.
  - `Concern`: a design or runtime gap with real consequence; fix directly or surface to the user, with a re-review only if the fix is substantial.
  - `Nit`: a marginal, optional improvement; terminal, and never triggers a re-review on its own.
- The how-to-use doc teaches whoever consumes the review, a person or an agent handed the findings, how to act on its output, including the channels described below. Offer this as something to include, and when a how-to-use doc already exists, offer to fold the consumption guidance into it.

## Code Review Output (Context)

The `perform-code-review` skill reviews changes against the ADRs and this guidance. Its output is context for deciding with the user how much of it the guidance should reflect:

- **Severity findings:** `Blocker`, `Concern`, and `Nit`, each a defect handled per the ladder above.
- **ADR Conformance:** a section of its own, ranked above the lenses. A violation of an accepted ADR is a Blocker; a deliberate departure that leaves the ADR unamended is a Concern that the user resolves by dropping the departure or updating the ADR.
- **Architectural Reflection (Step-Back):** a channel outside the ladder, proposing that a simpler mental model or solution shape would serve the goal better. It is weighed against the original plan rather than applied as a fix, and never triggers a re-review. When it lands beyond the change's scope or in tension with the plan, the consuming agent stops and surfaces it to the user.

## Writing

When the user asks to write the guidance, read [persist.md](persist.md) and follow it.
