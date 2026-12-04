import * as path from "node:path";
import type { Asset, Frontmatter, TargetConfig } from "../schema.ts";
import { mergeFrontmatter, orderedFrontmatter, renderMarkdown, requireDescription } from "../frontmatter.ts";
import { transformBody } from "../transforms.ts";

function common(asset: Asset, target: TargetConfig): { frontmatter: Frontmatter; body: string } {
  // Commands run only when the user invokes them as slash commands.
  const base = asset.kind === "command" ? { "disable-model-invocation": true } : undefined;
  const frontmatter = mergeFrontmatter(base, asset.config.frontmatter, target.frontmatter);
  const body = transformBody(asset.body, asset, "antigravity");
  return { frontmatter, body };
}

// Antigravity exposes every skill as a slash command, so commands are rendered as skills.
export function renderAntigravity(asset: Asset, target: TargetConfig): Array<{ path: string; content: string; extrasDir?: string }> {
  if (asset.kind === "agent") throw new Error(`${asset.kind}:${asset.id}:antigravity: agents are not supported for Antigravity yet`);

  const { frontmatter, body } = common(asset, target);
  requireDescription(frontmatter, `${asset.kind}:${asset.id}:antigravity`);

  const rendered = orderedFrontmatter({ ...frontmatter, name: asset.id }, ["name", "description", "disable-model-invocation", "disable-slash-command"]);
  const skillDir = path.join("antigravity", "skills", asset.id);
  return [{ path: path.join(skillDir, "SKILL.md"), content: renderMarkdown(rendered, body), extrasDir: skillDir }];
}
