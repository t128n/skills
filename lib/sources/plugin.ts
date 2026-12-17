import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, posix } from "node:path";
import { readSkillFiles, type SkillFile } from "#lib/archive.ts";
import type { PluginSkillDep } from "#lib/config.ts";
import { NAME_RE } from "#lib/constants.ts";
import type { Context } from "#lib/context.ts";
import { parseFrontmatter } from "#lib/frontmatter.ts";
import { type Published, packSkill } from "#lib/registry.ts";
import { githubSourceUrl } from "#lib/sources/github.ts";
import { compare, fail } from "#lib/utils.ts";

interface PluginManifest {
  name: string;
  version?: string;
}

function readManifest(pluginRoot: string, label: string): PluginManifest {
  const path = join(pluginRoot, "plugin.json");
  if (!existsSync(path)) fail(`${label}: no plugin.json manifest at the plugin root`);
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(path, "utf8"));
  } catch (err) {
    fail(`${label}/plugin.json: invalid JSON (${(err as Error).message})`);
  }
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) fail(`${label}/plugin.json: manifest must be an object`);
  const manifest = raw as Record<string, unknown>;
  if (typeof manifest.name !== "string" || !NAME_RE.test(manifest.name)) {
    fail(`${label}/plugin.json: "name" must be a lowercase hyphenated plugin name`);
  }
  if (manifest.version !== undefined && typeof manifest.version !== "string") {
    fail(`${label}/plugin.json: "version" must be a string`);
  }
  return { name: manifest.name, ...(typeof manifest.version === "string" ? { version: manifest.version } : {}) };
}

function pluginRootFor(ctx: Context, source: string, plugin: string, commit: string): { pluginRoot: string; pluginRel: string; repoDir: string } {
  const repoDir = ctx.git.checkout(source, commit);
  const pluginRoot = join(repoDir, plugin);
  if (!existsSync(pluginRoot) || !statSync(pluginRoot).isDirectory()) fail(`${source}@${commit.slice(0, 7)}: no plugin directory "${plugin}"`);
  readManifest(pluginRoot, `${source}/${plugin}`);
  return { repoDir, pluginRoot, pluginRel: plugin.replace(/\/+$/, "") || "." };
}

/** Every skill in a plugin's `skills/` directory at one locked commit. */
export function listPluginSkills(source: string, plugin: string, commit: string, ctx: Context): string[] {
  const { pluginRoot } = pluginRootFor(ctx, source, plugin, commit);
  const skillsRoot = join(pluginRoot, "skills");
  if (!existsSync(skillsRoot) || !statSync(skillsRoot).isDirectory()) fail(`${source}/${plugin}: no skills directory`);
  const names: string[] = [];
  for (const entry of readdirSync(skillsRoot, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const skillMd = join(skillsRoot, entry.name, "SKILL.md");
    if (!existsSync(skillMd)) continue;
    const name = parseFrontmatter(readFileSync(skillMd, "utf8"), skillMd).name;
    if (!NAME_RE.test(name) || name.length > 64) fail(`${source}/${plugin}/skills/${entry.name}: invalid skill name ${JSON.stringify(name)}`);
    if (name !== entry.name) fail(`${source}/${plugin}/skills/${entry.name}: frontmatter name ${JSON.stringify(name)} differs from the directory name`);
    names.push(name);
  }
  if (names.length === 0) fail(`${source}/${plugin}: no skills found under skills/`);
  return names.sort(compare);
}

function escapeRe(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function renameProse(text: string, renames: Record<string, string>): string {
  let out = text;
  for (const [from, to] of Object.entries(renames)) {
    if (from === to) continue;
    const old = escapeRe(from);
    out = out
      .replace(new RegExp(`(^|[^A-Za-z0-9_-])/${old}(?![A-Za-z0-9_-])`, "g"), `$1/${to}`)
      .replace(new RegExp(`\\*\\*${old}\\*\\*`, "g"), `**${to}**`)
      .replace(new RegExp(`\`${old}\``, "g"), `\`${to}\``)
      .replace(new RegExp(`^${old}:`, "gm"), `${to}:`)
      .replace(new RegExp(`\\.\\./${old}/`, "g"), `../${to}/`);
  }
  return out;
}

function renameFrontmatter(text: string, published: string): string {
  const match = text.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return text;
  return `---\n${match[1].replace(/^name:.*$/m, `name: ${published}`)}\n---${text.slice(match[0].length)}`;
}

interface LinkContext {
  source: string;
  commit: string;
  plugin: string;
  skill: string;
  renames: Record<string, string>;
}

function upstreamUrl(link: LinkContext, repoRelPath: string, isDirectory: boolean): string {
  const encoded = repoRelPath.split("/").map(encodeURIComponent).join("/");
  return `https://github.com/${link.source}/${isDirectory ? "tree" : "blob"}/${link.commit}/${encoded}`;
}

function rewriteLinks(text: string, relativePath: string, installedSkill: string, pluginRoot: string, link: LinkContext): string {
  const currentPath = posix.join("skills", link.skill, relativePath);
  const installedPath = posix.join(installedSkill, relativePath);
  return text.replace(/\]\(([^)\s]+)([^)]*)\)/g, (all, href: string, tail: string) => {
    if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith("#") || href.startsWith("/")) return all;
    const split = href.match(/^([^#?]*)(.*)$/);
    const target = split?.[1] ?? "";
    const suffix = split?.[2] ?? "";
    if (!target) return all;
    const resolved = posix.normalize(posix.join(posix.dirname(currentPath), target)).replace(/\/+$/, "");
    const fragments = suffix;
    // Links inside the same skill keep working in place.
    if (resolved === posix.join("skills", link.skill) || resolved.startsWith(`skills/${link.skill}/`)) return all;
    if (resolved.startsWith("skills/")) {
      const rest = resolved.slice("skills/".length);
      const slash = rest.indexOf("/");
      const upstream = slash === -1 ? rest : rest.slice(0, slash);
      const child = slash === -1 ? "" : rest.slice(slash);
      const published = link.renames[upstream] ?? upstream;
      let relative = posix.relative(posix.dirname(installedPath), `${published}${child}`);
      if (!relative.startsWith(".")) relative = `./${relative}`;
      if (target.endsWith("/")) relative += "/";
      return `](${relative}${fragments}${tail})`;
    }
    // Non-skill plugin content is not published; point at the pinned upstream copy.
    const repoRel = posix.normalize(posix.join(link.plugin, resolved).replace(/^\.\//, ""));
    const full = join(pluginRoot, resolved);
    const isDirectory = existsSync(full) && statSync(full).isDirectory();
    return `](${upstreamUrl(link, repoRel, isDirectory)}${fragments}${tail})`;
  });
}

/** Package one skill from a plugin that follows the Agent Plugins layout. */
export async function buildPluginSkill(dep: PluginSkillDep, commit: string, ctx: Context): Promise<Published> {
  const label = `${dep.source}/${dep.plugin}`;
  const { repoDir, pluginRoot, pluginRel } = pluginRootFor(ctx, dep.source, dep.plugin, commit);
  const skillRel = posix.join(pluginRel === "." ? "" : pluginRel, "skills", dep.skill);
  const skillDir = join(pluginRoot, "skills", dep.skill);
  if (!existsSync(join(skillDir, "SKILL.md"))) fail(`${label}: skill "${dep.skill}" not found under skills/`);
  const modes = ctx.git.fileModes(repoDir, skillRel);
  const link: LinkContext = { source: dep.source, commit, plugin: pluginRel, skill: dep.skill, renames: dep.renames };
  const files: SkillFile[] = readSkillFiles(skillDir).map((file) => {
    const relative = file.path;
    const data = relative.endsWith(".md")
      ? Buffer.from(
          renameProse(
            rewriteLinks(
              relative === "SKILL.md" ? renameFrontmatter(file.data.toString("utf8"), dep.as) : file.data.toString("utf8"),
              relative,
              dep.as,
              pluginRoot,
              link,
            ),
            dep.renames,
          ),
        )
      : file.data;
    return { path: relative, data, executable: modes.get(relative) === "100755" };
  });
  const sourceUrl = githubSourceUrl(dep.source, commit, skillRel);
  return packSkill(
    files,
    {
      name: dep.as,
      skill: dep.as,
      sourceUrl,
      source: {
        label: `Plugin ${dep.source}/${dep.plugin}@${commit.slice(0, 7)}`,
        url: `https://github.com/${dep.source}/tree/${commit}/${pluginRel === "." ? "" : pluginRel}`,
      },
    },
    `${dep.source}#${dep.skill}`,
  );
}
