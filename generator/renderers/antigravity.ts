import * as path from "node:path";
import type { Asset, Frontmatter, TargetConfig } from "../schema.ts";
import { mergeFrontmatter, orderedFrontmatter, renderMarkdown, requireDescription } from "../frontmatter.ts";
import { transformBody } from "../transforms.ts";

function common(asset: Asset, target: TargetConfig): { frontmatter: Frontmatter; body: string } {
  const frontmatter = mergeFrontmatter(asset.config.frontmatter, target.frontmatter);
  const body = transformBody(asset.body, asset, "antigravity");
  return { frontmatter, body };
}

export function renderAntigravity(asset: Asset, target: TargetConfig): Array<{ path: string; content: string; extrasDir?: string }> {
  if (asset.kind === "agent") throw new Error(`${asset.kind}:${asset.id}:antigravity: agents are not supported for Antigravity yet`);

  const { frontmatter, body } = common(asset, target);
  requireDescription(frontmatter, `${asset.kind}:${asset.id}:antigravity`);

  const rendered = orderedFrontmatter({ ...frontmatter, name: asset.id }, ["name", "description", "disable-model-invocation", "disable-slash-command"]);
  const skillDir = path.join("antigravity", "skills", asset.id);
  return [{ path: path.join(skillDir, "SKILL.md"), content: renderMarkdown(rendered, body), extrasDir: skillDir }];
}
