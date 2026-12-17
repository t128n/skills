import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseFrontmatter } from "#lib/frontmatter.ts";
import type { SkillRegistry } from "#lib/registry.ts";
import { compare, fail, safeRelativePath } from "#lib/utils.ts";

export const PLUGIN_PACKAGES = [
  ["t128n-skills-chatgpt.zip", "plugin.json"],
  ["t128n-skills-claude.zip", ".claude-plugin/plugin.json"],
] as const;

/** Keep the original instructions and resources; normalize only an explicitly aliased name. */
function pluginSkillMd(data: Buffer, name: string): Buffer {
  const text = data.toString("utf8");
  if (parseFrontmatter(text, name).name === name) return data;
  // A published alias is allowed in the discovery index, but plugins identify the
  // skill by frontmatter name. Replace just the top-level name in the YAML header.
  const header = /^(---\r?\n)([\s\S]*?)(\r?\n---(?:\r?\n|$))/;
  const rewritten = text.replace(header, (_, start: string, yaml: string, end: string) =>
    start + yaml.replace(/^name:[^\r\n]*$/m, `name: ${name}`) + end,
  );
  if (parseFrontmatter(rewritten, name).name !== name) fail(`${name}: cannot normalize the skill alias for plugins`);
  return Buffer.from(rewritten);
}

/** Build native, deterministic ZIPs from the same locked registry as the discovery index. */
export function writePluginPackages(siteDir: string, registry: SkillRegistry): void {
  const packages = PLUGIN_PACKAGES.map(([filename, manifest]) => [
    filename,
    manifest,
    readFileSync(new URL(`../${manifest}`, import.meta.url), "utf8"),
  ]);
  const entries = registry.all().flatMap((skill) =>
    [...skill.files].sort((a, b) => compare(a.path, b.path)).map((file) => ({
      path: safeRelativePath(`skills/${skill.name}/${file.path}`, "plugin entry"),
      data: (file.path === "SKILL.md" ? pluginSkillMd(file.data, skill.name) : file.data).toString("base64"),
      executable: file.executable,
    })),
  );
  const result = spawnSync("python3", [fileURLToPath(new URL("./plugin-zip.py", import.meta.url)), siteDir], {
    input: JSON.stringify({ packages, entries }),
    encoding: "utf8",
  });
  if (result.error) fail(`could not build plugin ZIPs (Python 3 required): ${result.error.message}`);
  if (result.status !== 0) fail(`plugin ZIP build failed: ${result.stderr.trim() || result.signal}`);
}
