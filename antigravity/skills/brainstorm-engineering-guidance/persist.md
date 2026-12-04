# Persisting Guidance

Write the guidance from the conversation, which is the source of truth. When the conversation has not yet converged on the guidance shape and key principles, say what remains open and continue brainstorming before writing.

## Location

Write where the repository's guidance already lives, as its agent instructions or existing docs show. For a repository without guidance, suggest `docs/engineering-guidance/` with `README.md` as the entry point, and use the location the user settles on.

## Shape

Unless the conversation settled on a better structure, start from:

- `README.md`: the entry point, with a reading order and the lens index
- a principles doc
- `how-to-use.md`
- a small `lenses/` set, likely including architecture, modules, and boundaries, and state, effects, and runtime behavior

Refactor existing guidance as substantially as a cleaner, more coherent result calls for: merge, split, rewrite, rename, or remove docs when that materially improves clarity, navigation, or duplication.

When the conversation produced severity calibration or rules for consuming the code review's output, record them briefly in `how-to-use.md` or inline where they are load-bearing. Record only the calibration and consumption rules the conversation produced.

## Quality

- Optimize for clarity, concision, durability, low duplication, and easy scanning.
- Make the guidance useful during coding and review, for both humans and AI agents.
- Keep the tone pragmatic, question-driven, and non-prescriptive.
- Leave out stale code snippets, policy-heavy language, style-guide trivia, and framework folklore, unless they reflect repeated risk in this repository.
- Prefer a small, coherent doc set over a sprawling manual.

## Finish

Summarize what was created, updated, merged, renamed, or removed.

Then check whether the repository's agent instructions, such as `AGENTS.md` or `CLAUDE.md`, point agents to the guidance entry point and its reading order, and to the ADR index when one exists. When they do not, or point to stale paths, suggest the lines to add so coding agents and the code review can find the guidance, and leave the edit to the user.
