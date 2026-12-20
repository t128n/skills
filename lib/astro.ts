import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createSatteriMarkdownProcessor } from "@astrojs/markdown-satteri";
import { build as astroBuild, type AstroIntegration } from "astro";
import sanitizeHtml from "sanitize-html";
import { assemble, type VendorReader } from "#lib/assemble.ts";
import { buildCatalog, catalogJson, rawFilePath, rawFileUrl, readableFiles, siteUrl, skillPagePath } from "#lib/catalog.ts";
import { assertLockMatchesConfig, expandConfig, loadConfig, loadLock, type Config, type ExpandedConfig, type Lock } from "#lib/config.ts";
import { ASSETS_DIR, BASE_PATH, PUBLIC_URL, WELL_KNOWN, type Paths } from "#lib/constants.ts";
import type { Context } from "#lib/context.ts";
import { readVendored } from "#lib/filesystem.ts";
import { MARKETPLACE_FILE, generatePlugins, pluginContentDigest, pluginVersion } from "#lib/plugins.ts";
import { artifactPath, type SkillRegistry } from "#lib/registry.ts";
import { fail } from "#lib/utils.ts";

// Builds are offline and deterministic: never send Astro telemetry.
process.env.ASTRO_TELEMETRY_DISABLED = "1";

const ASTRO_ROOT = fileURLToPath(new URL("..", import.meta.url));
const GLOBAL_INSTRUCTIONS_SOURCE = join(ASTRO_ROOT, "instructions", "global.md");
const GLOBAL_INSTRUCTIONS_FILE = "global.md";

export interface BuildOverrides {
  config: Config;
  lock: Lock;
  readVendor: VendorReader;
}

export interface SiteFile {
  path: string;
  url: string;
}

export interface SiteSkill {
  name: string;
  description: string;
  digest: string;
  source: string;
  sourceUrl?: string;
  pageUrl: string;
  skillMdUrl: string;
  artifactUrl: string;
  artifactPath: string;
  canonicalUrl: string;
  files: SiteFile[];
  markdownHtml: string;
}

export interface SiteModel {
  publicUrl: string;
  basePath: string;
  marketplaceUrl: string;
  catalogUrl: string;
  indexUrl: string;
  pluginVersion: string;
  skills: SiteSkill[];
}

export interface LoadedSite {
  registry: SkillRegistry;
  config: ExpandedConfig;
  lock: Lock;
  model: SiteModel;
}

/**
 * Skill Markdown comes from external repositories and may hold raw HTML, which the
 * renderer passes through. Keep only the tags Markdown produces, without scripts,
 * event handlers or `javascript:` URLs. Other tags are escaped, so placeholders
 * such as `<slug>` in prose show as text.
 */
const SKILL_HTML: sanitizeHtml.IOptions = {
  allowedTags: [...sanitizeHtml.defaults.allowedTags, "img", "del", "input", "details", "summary"],
  disallowedTagsMode: "escape",
  allowedAttributes: {
    "*": ["id", "class"],
    a: ["href", "name", "title"],
    img: ["src", "alt", "title", "width", "height"],
    input: ["type", "checked", "disabled"],
    th: ["align"],
    td: ["align"],
    ol: ["start"],
  },
};

function renderSkillHtml(html: string): string {
  return sanitizeHtml(html, SKILL_HTML);
}

function stripFrontmatter(text: string): string {
  return text.replace(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/, "");
}

export async function buildSiteModel(registry: SkillRegistry): Promise<SiteModel> {
  const catalog = buildCatalog(registry);
  const entries = new Map(catalog.skills.map((entry) => [entry.name, entry] as const));
  const processor = await createSatteriMarkdownProcessor({ syntaxHighlight: false });
  const skills: SiteSkill[] = [];
  for (const skill of registry.all()) {
    const entry = entries.get(skill.name)!;
    const skillMd = skill.files.find((file) => file.path === "SKILL.md");
    if (!skillMd) fail(`${skill.name}: SKILL.md is missing from the artifact`);
    const { code } = await processor.render(stripFrontmatter(skillMd.data.toString("utf8")));
    skills.push({
      name: entry.name,
      description: entry.description,
      digest: entry.digest,
      source: entry.source,
      ...(skill.source.url ? { sourceUrl: skill.source.url } : {}),
      pageUrl: entry.pageUrl,
      skillMdUrl: entry.skillMdUrl,
      artifactUrl: entry.artifactUrl,
      artifactPath: artifactPath(skill),
      canonicalUrl: `${PUBLIC_URL}${skillPagePath(skill.name)}`,
      files: readableFiles(skill).map((file) => ({ path: file.path, url: rawFileUrl(skill.name, file.path) })),
      markdownHtml: renderSkillHtml(code),
    });
  }
  return {
    publicUrl: PUBLIC_URL,
    basePath: BASE_PATH,
    marketplaceUrl: siteUrl(MARKETPLACE_FILE),
    catalogUrl: siteUrl("catalog.json"),
    indexUrl: siteUrl(`${WELL_KNOWN}/index.json`),
    pluginVersion: pluginVersion(pluginContentDigest(registry)),
    skills,
  };
}

function escapeXml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);
}

function guideRedirectHtml(): string {
  const target = `${BASE_PATH}catalog/`;
  const canonical = `${PUBLIC_URL}catalog/`;
  return `<!doctype html>
<html lang="en">
    <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta http-equiv="refresh" content="0; url=${target}" />
        <link rel="canonical" href="${canonical}" />
        <title>Moved to catalog · @t128n/skills</title>
    </head>
    <body>
        <p>This page moved to <a href="${target}">${target}</a>.</p>
    </body>
</html>
`;
}

function sitemapXml(model: SiteModel): string {
  const urls = [
    model.publicUrl,
    siteUrl("quickstart/"),
    siteUrl("catalog/"),
    ...model.skills.map((skill) => skill.canonicalUrl),
  ];
  const entries = urls
    .map((url) => `    <url><loc>${escapeXml(url)}</loc></url>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`;
}

/** Write the non-page outputs from the same loaded registry during the Astro build. */
export function writeGeneratedSite(outDir: string, loaded: LoadedSite): void {
  const { registry, model } = loaded;
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, ".nojekyll"), "");
  mkdirSync(join(outDir, WELL_KNOWN), { recursive: true });
  registry.write(join(outDir, WELL_KNOWN));
  generatePlugins(outDir, registry);
  writeFileSync(join(outDir, "catalog.json"), catalogJson(registry));
  for (const skill of registry.all()) {
    for (const file of readableFiles(skill)) {
      const full = join(outDir, rawFilePath(skill.name, file.path));
      mkdirSync(dirname(full), { recursive: true });
      writeFileSync(full, file.data);
    }
  }
  writeFileSync(join(outDir, GLOBAL_INSTRUCTIONS_FILE), readFileSync(GLOBAL_INSTRUCTIONS_SOURCE));
  writeFileSync(join(outDir, "guide.html"), guideRedirectHtml());
  writeFileSync(join(outDir, "sitemap.xml"), sitemapXml(model));
  writeFileSync(
    join(outDir, "robots.txt"),
    `User-agent: *\nAllow: /\nSitemap: ${PUBLIC_URL}sitemap.xml\n`,
  );
}

/**
 * Astro bundles the React renderer's client entry even when no component hydrates.
 * The pages are static and link no script, so the bundle is dead output.
 */
function removeClientScripts(outDir: string): void {
  const assets = join(outDir, ASSETS_DIR);
  for (const file of readdirSync(assets, { withFileTypes: true })) {
    if (file.isFile() && file.name.endsWith(".js")) rmSync(join(assets, file.name));
  }
}

const VIRTUAL_MODULE_ID = "virtual:t128n-skills";
const RESOLVED_VIRTUAL_ID = "\0" + VIRTUAL_MODULE_ID;

function siteDataPlugin(model: SiteModel) {
  return {
    name: "t128n-skills-site-data",
    resolveId(id: string) {
      return id === VIRTUAL_MODULE_ID ? RESOLVED_VIRTUAL_ID : undefined;
    },
    load(id: string) {
      return id === RESOLVED_VIRTUAL_ID ? `export const site = ${JSON.stringify(model)};` : undefined;
    },
  };
}

async function loadSite(paths: Paths, ctx: Context, overrides?: BuildOverrides): Promise<LoadedSite> {
  const config = overrides?.config ?? loadConfig(paths.config);
  const lock = overrides?.lock ?? loadLock(paths.lock);
  assertLockMatchesConfig(config, lock);
  const expanded = expandConfig(config, lock);
  const readVendor = overrides?.readVendor ?? ((digest: string) => readVendored(paths.vendor, digest));
  const registry = await assemble(paths, expanded, lock, ctx, readVendor);
  const model = await buildSiteModel(registry);
  return { registry, config: expanded, lock, model };
}

export function createSkillSiteIntegration(options: {
  paths: Paths;
  ctx: Context;
  overrides?: BuildOverrides;
  onLoaded: (loaded: LoadedSite) => void;
}): AstroIntegration {
  let loaded: LoadedSite | undefined;
  return {
    name: "t128n-skills",
    hooks: {
      "astro:config:setup": async ({ updateConfig }) => {
        loaded = await loadSite(options.paths, options.ctx, options.overrides);
        options.onLoaded(loaded);
        updateConfig({ vite: { plugins: [siteDataPlugin(loaded.model) as never] } });
      },
      "astro:build:done": async ({ dir }) => {
        if (!loaded) fail("Astro finished without loading the skill registry");
        removeClientScripts(fileURLToPath(dir));
        writeGeneratedSite(fileURLToPath(dir), loaded);
      },
    },
  };
}

/** Run one Astro build into `outDir`, loading the registry once through the integration. */
export async function runAstroBuild(
  outDir: string,
  paths: Paths,
  ctx: Context,
  overrides?: BuildOverrides,
): Promise<LoadedSite> {
  let loaded: LoadedSite | undefined;
  const integration = createSkillSiteIntegration({
    paths,
    ctx,
    ...(overrides ? { overrides } : {}),
    onLoaded: (site) => {
      loaded = site;
    },
  });
  await astroBuild({
    root: ASTRO_ROOT,
    outDir,
    logLevel: "silent",
    integrations: [integration],
  });
  if (!loaded) fail("Astro build did not load the skill registry");
  return loaded;
}
