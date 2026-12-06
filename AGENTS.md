# Coding agent configurations

This repo holds the configuration for various coding harnesses like OpenCode, Pi, Claude Code, Codex, Antigravity.

## Repo structure

Canonical source

- `source/skills`: Canonical skill assets. There are no commands or prompts: anything invoked by name is a skill, with model auto-invocation disabled per target when it should run only on explicit request. Skill bodies never use `$ARGUMENTS`; the model reads the user's request from the conversation. Each asset has `asset.yaml` for metadata/frontmatter and `body.md` for the prompt body.
- `source/agents`: Canonical agent/subagent assets.
- `source/harnesses`: Handwritten harness config that is copied into generated harness directories.
- `source/instructions`: Plain Markdown common instructions, generated in alphabetical filename order and installed only by explicit opt-in.

Generated harness directories

- `opencode`, `pi`, `claude`, `codex`, `antigravity`, and `isagi` are fully generated. Do not edit them directly.
- These directories are destructively recreated by `pnpm run generate`; make all changes under `source/` instead.
- Generated outputs are committed so consumers can use the repo without running generation after every pull.

Generation and install commands

- `pnpm run generate`: install each canonical Isagi workflow with `pnpm install --frozen-lockfile`, then run its `typecheck`, `test`, `build`, and `verify` scripts before recreating `opencode`, `pi`, `claude`, `codex`, `antigravity`, and `isagi` from `source/`. It then runs `npm install` in generated Pi extension folders and `pnpm install --frozen-lockfile` in generated Isagi workflow folders that contain a `package.json`.
- `pnpm run check`: verify committed generated outputs match `source/`.
- `pnpm run harness:install`: copy generated assets for Codex, OpenCode, Pi, Claude Code, Antigravity, and Isagi into each harness home, overwriting repo-managed destination files while leaving installed common instructions untouched.
- `pnpm run harness:instructions`: explicitly reconcile all generated common instructions for the coding harnesses; optionally pass a harness name. Independent instruction inventories track ownership, including locally edited managed content.
- `pnpm run harness:clear`: remove inventory-owned resources and common instructions from each harness home.
- `pnpm run harness:sync`: run generation once, then install all harnesses.
- Per-harness install/clear scripts also exist: `codex:*`, `opencode:*`, `pi:*`, `claude:*`, `antigravity:*`, and `isagi:*`.

After changing canonical assets or generator behavior, suggest that the user run `pnpm run generate` and `pnpm run harness:install` so generated outputs and global harness installs are refreshed.

Pi specific config

- All customizations to Pi should be done via the extension only. Never change the core.
- When planning changes to Pi extensions (new or existing) always take into account how the change will affect other extensions. Don't worry about the `multi-agent` extension. That's legacy.
- All Pi extension code is present in `source/harnesses/pi/extensions`.

Isagi specific config

- ALl Isagi workflows is present in `source/harnesses/isagi/workflows`.

## Rules for authoring sources (like skills, subagents, workflows)

- Always load the prompting guides:
  - Fable 5.2: https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-fable-5-2
  - GPT 6.2: https://developers.openai.com/api/docs/guides/latest-model?model=gpt-6.2-astra
- Always lean in to trust the model's intelligence to follow intent.
- We always keep decision making and critical thinking to be the responsiblity of the user. Never delegate thinking to agents
- In all prompts, skills, agents we write, describe the behavior and outcome we want. Use negative instructions only for genuine constraints or demonstrated failure modes—not as residue from the previous skill.
- Never wrap sentences
