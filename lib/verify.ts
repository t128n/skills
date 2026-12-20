import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import Ajv2020 from "ajv/dist/2020";
import catalogSchema from "../schemas/catalog.schema.json" with { type: "json" };
import marketplaceSchema from "../schemas/marketplace.schema.json" with { type: "json" };
import pluginSchema from "../schemas/plugin-manifest.schema.json" with { type: "json" };
import { isGzip, readTarGz, type SkillFile } from "#lib/archive.ts";
import { isReadableTextFile, isScriptFile, rawFileUrl, skillPagePath, siteUrl } from "#lib/catalog.ts";
import { parseIndex } from "#lib/config.ts";
import { ASSETS_DIR, BASE_PATH, MAX_ARCHIVE_BYTES, PUBLIC_URL, SITE_PREFIX, WELL_KNOWN } from "#lib/constants.ts";
import { parseFrontmatter } from "#lib/frontmatter.ts";
import {
  MARKETPLACE_FILE,
  PLUGIN_NAME,
  PLUGIN_PACKAGES,
  PLUGIN_STABLE_DIR,
  pluginSkillMd,
  pluginVersion,
  verifyPluginZip,
  type Marketplace,
} from "#lib/plugins.ts";
import { compare, safeRelativePath, sha256 } from "#lib/utils.ts";

const ENTRY_KEYS = ["description", "digest", "name", "type", "url"];
const CONTENT_TYPES: Record<string, string[]> = {
  index: ["application/json"],
  json: ["application/json"],
  "skill-md": ["text/markdown", "text/plain"],
  archive: ["application/gzip", "application/x-gzip"],
  text: ["text/markdown", "text/plain", "text/x-markdown"],
  html: ["text/html"],
  css: ["text/css"],
  zip: ["application/zip", "application/x-zip-compressed"],
  xml: ["application/xml", "text/xml"],
};

const ajv = new Ajv2020({ strict: true });
const validateCatalogJson = ajv.compile(catalogSchema);
const validateMarketplaceJson = ajv.compile(marketplaceSchema);
const validatePluginJson = ajv.compile(pluginSchema);

function schemaErrors(validate: { errors?: unknown }): string {
  return ajv.errorsText(validate.errors as never, { dataVar: "", separator: "; " }).trim();
}

interface Entry {
  name: string;
  type: "skill-md" | "archive";
  description: string;
  url: string;
  digest: string;
}

interface ArtifactData {
  entry: Entry;
  bytes: Buffer;
  files: SkillFile[];
}

/** Checks of the parsed index that do not depend on where the artifacts are. */
function checkIndex(raw: unknown, problems: string[]): Entry[] | undefined {
  let index;
  try {
    index = parseIndex(raw, "index.json");
  } catch (err) {
    problems.push((err as Error).message);
    return undefined;
  }

  const names = index.skills.map((s) => s.name);
  if (new Set(names).size !== names.length) problems.push("index.json lists a skill name twice");
  if (names.some((name, i) => i > 0 && compare(names[i - 1], name) > 0)) problems.push("index.json is not sorted by name");
  for (const entry of index.skills) {
    const keys = Object.keys(entry).sort(compare);
    if (keys.join() !== ENTRY_KEYS.join()) problems.push(`${entry.name}: entry has fields other than ${ENTRY_KEYS.join(", ")}`);
    const expected = entry.type === "skill-md" ? `${entry.name}/SKILL.md` : `${entry.name}.tar.gz`;
    if (entry.url !== expected) problems.push(`${entry.name}: url should be ${expected}, got ${entry.url}`);
  }
  return index.skills;
}

async function checkArtifact(entry: Entry, bytes: Buffer, problems: string[]): Promise<SkillFile[] | undefined> {
  const where = `${entry.name} (${entry.url})`;
  if (sha256(bytes) !== entry.digest) problems.push(`${where}: digest does not match the bytes (${sha256(bytes)})`);
  try {
    if (entry.type === "skill-md") {
      if (isGzip(bytes)) {
        problems.push(`${where}: type skill-md but content is gzip`);
        return undefined;
      }
      parseFrontmatter(bytes.toString("utf8"), where);
      return [{ path: "SKILL.md", data: bytes, executable: false }];
    }
    if (!isGzip(bytes)) {
      problems.push(`${where}: type archive but content is not gzip`);
      return undefined;
    }
    const files = await readTarGz(bytes, where);
    const skillMd = files.find((f) => f.path === "SKILL.md");
    if (!skillMd) problems.push(`${where}: no SKILL.md at the archive root`);
    else parseFrontmatter(skillMd.data.toString("utf8"), `${where}/SKILL.md`);
    return files;
  } catch (err) {
    problems.push((err as Error).message);
    return undefined;
  }
}

function readJsonFile(path: string, label: string, problems: string[]): unknown {
  if (!existsSync(path)) {
    problems.push(`${label} is missing`);
    return undefined;
  }
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (err) {
    problems.push(`${label} is not valid JSON (${(err as Error).message})`);
    return undefined;
  }
}

function validateAgainst(
  validate: typeof validateMarketplaceJson,
  raw: unknown,
  label: string,
  problems: string[],
): boolean {
  if (raw === undefined) return false;
  if (!validate(raw)) {
    problems.push(`${label}: invalid manifest schema (${schemaErrors(validate)})`);
    return false;
  }
  return true;
}

function resolveSitePath(url: string, label: string, problems: string[]): string | undefined {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    problems.push(`${label}: invalid URL ${JSON.stringify(url)}`);
    return undefined;
  }
  const base = new URL(PUBLIC_URL);
  if (parsed.origin !== base.origin || !parsed.pathname.startsWith(base.pathname) || parsed.search || parsed.hash) {
    problems.push(`${label}: URL ${JSON.stringify(url)} leaves ${PUBLIC_URL}`);
    return undefined;
  }
  try {
    return parsed.pathname
      .slice(base.pathname.length)
      .split("/")
      .map((segment) => decodeURIComponent(segment))
      .join("/");
  } catch (err) {
    problems.push(`${label}: invalid URL encoding (${(err as Error).message})`);
    return undefined;
  }
}

/** Stylesheet URLs that an HTML page links, resolved against the public site URL. */
function stylesheetUrls(html: string): string[] {
  return [...html.matchAll(/<link\b[^>]*>/gi)]
    .map(([tag]) => tag)
    .filter((tag) => /\brel=["']stylesheet["']/i.test(tag))
    .flatMap((tag) => /\bhref=["']([^"']+)["']/i.exec(tag)?.[1] ?? [])
    .map((href) => new URL(href, PUBLIC_URL).toString());
}

function listFiles(root: string, rel = ""): string[] {
  const dir = rel ? join(root, rel) : root;
  if (!existsSync(dir)) return [];
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = rel ? `${rel}/${entry.name}` : entry.name;
    if (entry.isDirectory()) files.push(...listFiles(root, path));
    else if (entry.isFile()) files.push(path);
  }
  return files.sort(compare);
}

function expectedReadablePaths(files: SkillFile[]): string[] {
  return files
    .filter(isReadableTextFile)
    .map((file) => file.path)
    .sort(compare);
}

function verifySkillPages(
  siteDir: string,
  entries: Entry[],
  catalog: Array<{ name: string; digest: string; source: string; files: string[] }>,
  artifacts: Map<string, ArtifactData>,
  problems: string[],
): void {
  const links = entries.map((entry) => `${BASE_PATH}skill/${entry.name}/`);
  const indexHtml = readFileSync(join(siteDir, "index.html"), "utf8");
  const catalogHtml = readFileSync(join(siteDir, "catalog", "index.html"), "utf8");
  for (const [label, html] of [["index.html", indexHtml], ["catalog/index.html", catalogHtml]] as const) {
    if (html.includes("{{")) problems.push(`${label} has an unrendered template placeholder`);
    if (/<script\b/i.test(html)) problems.push(`${label} contains a script tag`);
    for (const link of links) {
      if (!html.includes(link)) {
        problems.push(`${label} does not link every skill (missing ${link})`);
        break;
      }
    }
  }
  const quickstart = join(siteDir, "quickstart", "index.html");
  if (!existsSync(quickstart)) problems.push("quickstart/index.html is missing");
  else {
    const html = readFileSync(quickstart, "utf8");
    if (html.includes("{{")) problems.push("quickstart/index.html has an unrendered template placeholder");
    if (!html.includes(`npx skills add ${PUBLIC_URL}`)) problems.push("quickstart/index.html lacks the terminal install command");
  }

  for (const item of catalog) {
    const artifact = artifacts.get(item.name);
    const pagePath = join(siteDir, "skill", item.name, "index.html");
    if (!existsSync(pagePath)) {
      problems.push(`skill/${item.name}/index.html is missing`);
      continue;
    }
    const html = readFileSync(pagePath, "utf8");
    if (/<script\b/i.test(html)) problems.push(`skill/${item.name}/index.html contains a script tag`);
    if (!html.includes(siteUrl(skillPagePath(item.name)))) problems.push(`skill/${item.name}/index.html lacks its canonical URL`);
    if (!html.includes(item.digest)) problems.push(`skill/${item.name}/index.html lacks its digest`);
    if (!html.includes(item.source)) problems.push(`skill/${item.name}/index.html lacks its source`);
    for (const link of links) {
      if (!html.includes(link)) {
        problems.push(`skill/${item.name}/index.html does not list every skill (missing ${link})`);
        break;
      }
    }
    if (!artifact) continue;
    const expected = expectedReadablePaths(artifact.files);
    for (const filePath of expected) {
      const raw = join(siteDir, "skill", item.name, filePath);
      if (!existsSync(raw)) {
        problems.push(`raw skill file skill/${item.name}/${filePath} is missing`);
        continue;
      }
      const bytes = readFileSync(raw);
      const original = artifact.files.find((file) => file.path === filePath);
      if (!original || Buffer.compare(bytes, original.data) !== 0) {
        problems.push(`raw skill file skill/${item.name}/${filePath} does not match the artifact bytes`);
      }
    }
    const actual = listFiles(join(siteDir, "skill", item.name)).filter((path) => path !== "index.html");
    const expectedSet = new Set(expected);
    for (const path of actual) {
      if (!expectedSet.has(path)) problems.push(`skill/${item.name}/${path} exposes a non-text file or unexpected file`);
    }
    for (const path of expected) {
      if (!actual.includes(path)) problems.push(`skill/${item.name}/${path} is not published as a raw file`);
    }
    for (const file of artifact.files) {
      if (isScriptFile(file) && actual.includes(file.path)) {
        problems.push(`skill/${item.name}/${file.path} exposes a script as a raw file`);
      }
    }
  }
}

function verifyCatalogDist(
  siteDir: string,
  raw: unknown,
  entries: Entry[],
  artifacts: Map<string, ArtifactData>,
  problems: string[],
): void {
  if (!validateAgainst(validateCatalogJson, raw, "catalog.json", problems)) return;
  const catalog = raw as { skills: Array<Record<string, unknown>> };
  const indexByName = new Map(entries.map((entry) => [entry.name, entry] as const));
  const names = catalog.skills.map((entry) => entry.name as string);
  if (new Set(names).size !== names.length) problems.push("catalog.json lists a skill name twice");
  if (names.length !== entries.length || names.some((name, i) => name !== entries[i].name)) {
    problems.push("catalog.json does not list the same sorted skills as index.json");
  }
  const catalogItems: Array<{ name: string; digest: string; source: string; files: string[] }> = [];
  for (const rawEntry of catalog.skills) {
    const name = rawEntry.name as string;
    const indexEntry = indexByName.get(name);
    catalogItems.push({
      name,
      digest: rawEntry.digest as string,
      source: rawEntry.source as string,
      files: rawEntry.files as string[],
    });
    if (!indexEntry) continue;
    const artifact = artifacts.get(name);
    if (rawEntry.digest !== indexEntry.digest) problems.push(`catalog.json: ${name} digest differs from index.json`);
    if (rawEntry.description !== indexEntry.description) problems.push(`catalog.json: ${name} description differs from index.json`);
    if (rawEntry.pageUrl !== siteUrl(skillPagePath(name))) problems.push(`catalog.json: ${name} has wrong pageUrl`);
    if (rawEntry.skillMdUrl !== rawFileUrl(name, "SKILL.md")) problems.push(`catalog.json: ${name} has wrong skillMdUrl`);
    if (rawEntry.artifactUrl !== siteUrl(`${WELL_KNOWN}/${indexEntry.url}`)) problems.push(`catalog.json: ${name} has wrong artifactUrl`);
    if (artifact) {
      const expectedFiles = expectedReadablePaths(artifact.files).map((path) => rawFileUrl(name, path));
      const files = rawEntry.files as string[];
      if (files.length !== expectedFiles.length || files.some((url, i) => url !== expectedFiles[i])) {
        problems.push(`catalog.json: ${name} files do not list every readable text file in order`);
      }
      for (const url of files) {
        const rel = resolveSitePath(url, `catalog.json ${name} file`, problems);
        if (!rel) continue;
        const prefix = `skill/${name}/`;
        if (!rel.startsWith(prefix)) {
          problems.push(`catalog.json: ${name} file URL leaves the skill directory: ${url}`);
          continue;
        }
        const filePath = rel.slice(prefix.length);
        const original = artifact.files.find((file) => file.path === filePath);
        if (!original || !isReadableTextFile(original)) {
          problems.push(`catalog.json: ${name} lists a non-readable file ${filePath}`);
          continue;
        }
        const full = join(siteDir, rel);
        if (!existsSync(full)) {
          problems.push(`catalog.json: ${name} file ${url} does not exist`);
          continue;
        }
        const bytes = readFileSync(full);
        if (Buffer.compare(bytes, original.data) !== 0) problems.push(`catalog.json: ${name} file ${filePath} differs from the artifact`);
      }
    }
  }
  verifySkillPages(siteDir, entries, catalogItems, artifacts, problems);
}

function verifyPluginsDist(
  siteDir: string,
  indexBytes: Buffer,
  entries: Entry[],
  artifacts: Map<string, ArtifactData>,
  problems: string[],
): void {
  const expectedVersion = pluginVersion(sha256(indexBytes));
  const marketplacePath = join(siteDir, MARKETPLACE_FILE);
  const rawMarketplace = readJsonFile(marketplacePath, MARKETPLACE_FILE, problems);
  if (rawMarketplace === undefined) return;
  if (!validateAgainst(validateMarketplaceJson, rawMarketplace, MARKETPLACE_FILE, problems)) return;
  const marketplace = rawMarketplace as Marketplace;
  if (marketplace.version !== expectedVersion) problems.push(`${MARKETPLACE_FILE}: version does not match the locked content digest`);
  if (marketplace.plugins.length !== 1) problems.push(`${MARKETPLACE_FILE}: expected one plugin entry`);
  const plugin = marketplace.plugins.find((entry) => entry.name === PLUGIN_NAME) ?? marketplace.plugins[0];
  if (!plugin) return;
  if (plugin.name !== PLUGIN_NAME) problems.push(`${MARKETPLACE_FILE}: plugin name should be ${PLUGIN_NAME}`);
  if (plugin.version !== expectedVersion) problems.push(`${MARKETPLACE_FILE}: plugin version does not match the locked content digest`);
  const source = plugin.source;
  let parsedArchiveUrl: URL;
  try {
    parsedArchiveUrl = new URL(source.url);
  } catch {
    problems.push(`${MARKETPLACE_FILE}: archive URL is not valid`);
    return;
  }
  if (parsedArchiveUrl.protocol !== "https:") problems.push(`${MARKETPLACE_FILE}: archive URL must be HTTPS`);
  if (parsedArchiveUrl.origin !== new URL(PUBLIC_URL).origin || !parsedArchiveUrl.pathname.startsWith(new URL(PUBLIC_URL).pathname)) {
    problems.push(`${MARKETPLACE_FILE}: archive URL leaves ${PUBLIC_URL}`);
  }
  const relArchive = parsedArchiveUrl.pathname.slice(new URL(PUBLIC_URL).pathname.length);
  const match = relArchive.match(new RegExp(`^${PLUGIN_STABLE_DIR}/([a-f0-9]{64})/t128n-skills-claude\\.zip$`));
  if (!match) {
    problems.push(`${MARKETPLACE_FILE}: archive URL is not a content-addressed Claude package path`);
  } else if (match[1] !== source.sha256) {
    problems.push(`${MARKETPLACE_FILE}: archive URL digest differs from sha256`);
  }

  let claudeHex: string | undefined;
  const digestDirs = new Set<string>();
  const expectedZipEntries = new Map<string, { data: Buffer; executable: boolean }>();
  const allReadable = artifacts.size === entries.length;
  for (const entry of entries) {
    const artifact = artifacts.get(entry.name);
    if (!artifact) continue;
    for (const file of [...artifact.files].sort((a, b) => compare(a.path, b.path))) {
      expectedZipEntries.set(`skills/${entry.name}/${file.path}`, {
        data: file.path === "SKILL.md" ? pluginSkillMd(file.data, entry.name) : file.data,
        executable: file.executable,
      });
    }
  }

  for (const pkg of PLUGIN_PACKAGES) {
    const stableZipPath = join(siteDir, PLUGIN_STABLE_DIR, pkg.filename);
    if (!existsSync(stableZipPath)) {
      problems.push(`${PLUGIN_STABLE_DIR}/${pkg.filename} is missing`);
      continue;
    }
    const stableBytes = readFileSync(stableZipPath);
    const hex = sha256(stableBytes).slice("sha256:".length);
    if (pkg.key === "claude") claudeHex = hex;
    digestDirs.add(hex);
    const immutableZipPath = join(siteDir, PLUGIN_STABLE_DIR, hex, pkg.filename);
    if (!existsSync(immutableZipPath)) problems.push(`${PLUGIN_STABLE_DIR}/${hex}/${pkg.filename} is missing`);
    else if (Buffer.compare(readFileSync(immutableZipPath), stableBytes) !== 0) {
      problems.push(`${PLUGIN_STABLE_DIR}/${hex}/${pkg.filename} differs from the stable package`);
    }
    const rootZipPath = join(siteDir, pkg.filename);
    if (!existsSync(rootZipPath)) problems.push(`${pkg.filename} is missing`);
    else if (Buffer.compare(readFileSync(rootZipPath), stableBytes) !== 0) {
      problems.push(`${pkg.filename} differs from the current package`);
    }
    const stableManifestPath = join(siteDir, PLUGIN_STABLE_DIR, pkg.manifestPath);
    const manifestBytes = existsSync(stableManifestPath) ? readFileSync(stableManifestPath) : undefined;
    if (!manifestBytes) {
      problems.push(`${PLUGIN_STABLE_DIR}/${pkg.manifestPath} is missing`);
      continue;
    }
    const manifestText = manifestBytes.toString("utf8");
    const manifestRaw = readJsonFile(stableManifestPath, `${PLUGIN_STABLE_DIR}/${pkg.manifestPath}`, problems);
    if (manifestRaw !== undefined) {
      const valid = validateAgainst(validatePluginJson, manifestRaw, `${PLUGIN_STABLE_DIR}/${pkg.manifestPath}`, problems);
      if (valid) {
        const manifest = manifestRaw as { name?: unknown; version?: unknown };
        if (manifest.name !== PLUGIN_NAME) problems.push(`${PLUGIN_STABLE_DIR}/${pkg.manifestPath}: wrong plugin name`);
        if (manifest.version !== expectedVersion) {
          problems.push(`${PLUGIN_STABLE_DIR}/${pkg.manifestPath}: version does not match the locked content digest`);
        }
      }
    }
    const immutableManifestPath = join(siteDir, PLUGIN_STABLE_DIR, hex, pkg.manifestPath);
    if (!existsSync(immutableManifestPath)) problems.push(`${PLUGIN_STABLE_DIR}/${hex}/${pkg.manifestPath} is missing`);
    else if (Buffer.compare(readFileSync(immutableManifestPath), manifestBytes) !== 0) {
      problems.push(`${PLUGIN_STABLE_DIR}/${hex}/${pkg.manifestPath} differs from the current manifest`);
    }
    if (allReadable) {
      const expected = new Map(expectedZipEntries);
      expected.set(pkg.manifestPath, { data: manifestBytes, executable: false });
      problems.push(...verifyPluginZip(stableZipPath, pkg.manifestPath, manifestText, expected));
    }
  }
  if (claudeHex && source.sha256 !== claudeHex) {
    problems.push(`${MARKETPLACE_FILE}: sha256 does not match the published Claude archive`);
  }
  if (match && match[1] !== claudeHex) {
    problems.push(`${MARKETPLACE_FILE}: archive URL does not point at the current Claude archive`);
  }
  const pluginDir = join(siteDir, PLUGIN_STABLE_DIR);
  if (existsSync(pluginDir)) {
    const actualDirs = readdirSync(pluginDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && /^[a-f0-9]{64}$/.test(entry.name))
      .map((entry) => entry.name)
      .sort(compare);
    const expectedDirs = [...digestDirs].sort(compare);
    if (actualDirs.join() !== expectedDirs.join()) {
      problems.push(`${PLUGIN_STABLE_DIR}: digest directories do not match the current archives`);
    }
  }
}

/** Verify a built site directory (`dist/`, or a staging copy of it). Returns the list of problems. */
export async function verifyDist(dist: string): Promise<string[]> {
  const problems: string[] = [];
  const siteDir = join(dist, SITE_PREFIX);
  const outDir = join(siteDir, WELL_KNOWN);

  if (!existsSync(join(dist, ".nojekyll"))) problems.push(".nojekyll is missing at the site root");
  for (const file of [
    "index.html",
    "quickstart/index.html",
    "catalog/index.html",
    "catalog.json",
    "global.md",
    "guide.html",
    "sitemap.xml",
    "robots.txt",
  ]) {
    if (!existsSync(join(siteDir, file))) problems.push(`${file} is missing`);
  }
  if (existsSync(join(siteDir, "guide", "index.html"))) problems.push("guide/index.html must not be published");
  const assets = join(siteDir, ASSETS_DIR);
  if (existsSync(assets) && readdirSync(assets).some((file) => file.endsWith(".js"))) {
    problems.push(`${ASSETS_DIR}/ contains JavaScript; the site must ship no client scripts`);
  }
  for (const page of ["index.html", "quickstart/index.html", "catalog/index.html"]) {
    const file = join(siteDir, page);
    if (existsSync(file)) {
      const html = readFileSync(file, "utf8");
      if (html.includes("{{")) problems.push(`${page} has an unrendered template placeholder`);
      if (/<script\b/i.test(html)) problems.push(`${page} contains a script tag`);
      const stylesheets = stylesheetUrls(html);
      if (stylesheets.length === 0) problems.push(`${page} links no stylesheet`);
      for (const url of stylesheets) {
        const rel = resolveSitePath(url, `${page} stylesheet`, problems);
        if (rel !== undefined && !existsSync(join(siteDir, rel))) problems.push(`${page}: stylesheet ${rel} is missing`);
      }
    }
  }
  if (existsSync(join(siteDir, "guide.html"))) {
    const html = readFileSync(join(siteDir, "guide.html"), "utf8");
    if (!/http-equiv=["']refresh["']/i.test(html) || !html.includes(`url=${BASE_PATH}catalog/`)) {
      problems.push("guide.html does not redirect to /catalog/");
    }
  }

  const indexPath = join(outDir, "index.json");
  if (!existsSync(indexPath)) return [...problems, `${indexPath} is missing`];

  let indexBytes: Buffer;
  let raw: unknown;
  try {
    indexBytes = readFileSync(indexPath);
    raw = JSON.parse(indexBytes.toString("utf8"));
  } catch (err) {
    return [...problems, `index.json is not valid JSON (${(err as Error).message})`];
  }
  const entries = checkIndex(raw, problems);
  if (!entries) return problems;

  const artifacts = new Map<string, ArtifactData>();
  const indexDirUrl = new URL(["https://verify.invalid", SITE_PREFIX, WELL_KNOWN, "index.json"].filter(Boolean).join("/"));
  const indexDir = indexDirUrl.pathname.slice(0, indexDirUrl.pathname.lastIndexOf("/") + 1);
  for (const entry of entries) {
    const url = new URL(entry.url, indexDirUrl);
    if (url.origin !== indexDirUrl.origin || !url.pathname.startsWith(indexDir) || url.search || url.hash) {
      problems.push(`${entry.name}: url ${entry.url} does not stay below the index directory`);
      continue;
    }
    let rel: string;
    try {
      rel = safeRelativePath(decodeURIComponent(url.pathname.slice(indexDir.length)), `${entry.name} url`);
    } catch (err) {
      problems.push((err as Error).message);
      continue;
    }
    const file = join(outDir, rel);
    if (!existsSync(file)) {
      problems.push(`${entry.name}: ${entry.url} does not exist in the site`);
      continue;
    }
    const bytes = readFileSync(file);
    const files = await checkArtifact(entry, bytes, problems);
    if (files) artifacts.set(entry.name, { entry, bytes, files });
  }

  if (existsSync(join(siteDir, "catalog.json"))) {
    const rawCatalog = readJsonFile(join(siteDir, "catalog.json"), "catalog.json", problems);
    verifyCatalogDist(siteDir, rawCatalog, entries, artifacts, problems);
  }
  const sitemapPath = join(siteDir, "sitemap.xml");
  if (existsSync(sitemapPath)) {
    const xml = readFileSync(sitemapPath, "utf8");
    if (!xml.includes(`<loc>${PUBLIC_URL}</loc>`)) problems.push("sitemap.xml lacks the canonical root URL");
    for (const entry of entries) {
      if (!xml.includes(`<loc>${siteUrl(skillPagePath(entry.name))}</loc>`)) {
        problems.push(`sitemap.xml lacks ${entry.name}`);
        break;
      }
    }
  }
  verifyPluginsDist(siteDir, indexBytes, entries, artifacts, problems);
  return problems;
}

function isLocalHost(url: URL): boolean {
  return url.hostname === "localhost" || url.hostname === "127.0.0.1";
}

interface SiteCatalogEntry {
  name: string;
  description: string;
  pageUrl: string;
  skillMdUrl: string;
  artifactUrl: string;
  digest: string;
  source: string;
  files: string[];
}

function mapPublishedUrl(publishedUrl: string, base: URL, label: string, problems: string[]): URL | undefined {
  if (!publishedUrl.startsWith(PUBLIC_URL)) {
    problems.push(`${label}: URL ${JSON.stringify(publishedUrl)} does not use ${PUBLIC_URL}`);
    return undefined;
  }
  return new URL(publishedUrl.slice(PUBLIC_URL.length), base);
}

/** Check a deployed site over HTTP: status, no redirects, content types, digests. GET and HEAD. */
export async function verifyDeployed(baseUrl: string): Promise<string[]> {
  const problems: string[] = [];
  const base = new URL(baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`);
  if (base.protocol !== "https:" && !(base.protocol === "http:" && isLocalHost(base))) {
    return [`--base-url must be https (or http on localhost), got ${baseUrl}`];
  }
  const cache = new Map<string, Buffer>();

  const get = async (url: URL, kind: keyof typeof CONTENT_TYPES): Promise<Buffer | undefined> => {
    const cached = cache.get(url.toString());
    if (cached) return cached;
    for (const method of ["HEAD", "GET"]) {
      let res: Response;
      try {
        res = await fetch(url, { method, redirect: "manual", signal: AbortSignal.timeout(30_000) });
      } catch (err) {
        problems.push(`${method} ${url}: ${(err as Error).message}`);
        return undefined;
      }
      if (res.status !== 200) {
        problems.push(`${method} ${url} -> ${res.status}${res.headers.get("location") ? ` (redirect to ${res.headers.get("location")})` : ""}`);
        await res.body?.cancel();
        return undefined;
      }
      const type = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
      const allowed = CONTENT_TYPES[kind];
      const ok = kind === "text" ? type.startsWith("text/") || ["application/json", "application/xml", "application/yaml", "application/x-yaml", "application/toml"].includes(type) : allowed.includes(type);
      if (!ok) {
        problems.push(`${method} ${url}: content type ${JSON.stringify(type)}, expected ${kind === "text" ? "a plain text type" : allowed.join(" or ")}`);
      }
      if (method === "GET") {
        if (Number(res.headers.get("content-length")) > MAX_ARCHIVE_BYTES) {
          problems.push(`GET ${url}: larger than ${MAX_ARCHIVE_BYTES} bytes`);
          await res.body?.cancel();
          return undefined;
        }
        const bytes = Buffer.from(await res.arrayBuffer());
        cache.set(url.toString(), bytes);
        return bytes;
      }
    }
    return undefined;
  };

  const indexUrl = new URL(`${WELL_KNOWN}/index.json`, base);
  const indexBytes = await get(indexUrl, "index");
  if (!indexBytes) return problems;
  let entries: Entry[] | undefined;
  try {
    entries = checkIndex(JSON.parse(indexBytes.toString("utf8")), problems);
  } catch (err) {
    problems.push(`${indexUrl}: not valid JSON (${(err as Error).message})`);
  }
  if (!entries) return problems;

  const artifacts = new Map<string, ArtifactData>();
  for (const entry of entries) {
    const url = new URL(entry.url, indexUrl);
    if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) {
      problems.push(`${entry.name}: url ${entry.url} resolves outside ${base}`);
      continue;
    }
    const bytes = await get(url, entry.type);
    if (!bytes) continue;
    const files = await checkArtifact(entry, bytes, problems);
    if (files) artifacts.set(entry.name, { entry, bytes, files });
  }

  const pageUrls = [new URL("quickstart/", base), new URL("catalog/", base)];
  for (const pageUrl of pageUrls) {
    const bytes = await get(pageUrl, "html");
    if (bytes) {
      const html = bytes.toString("utf8");
      if (/<script\b/i.test(html)) problems.push(`${pageUrl}: page contains a script tag`);
    }
  }
  const home = await get(base, "html");
  if (home) {
    const html = home.toString("utf8");
    for (const entry of entries) {
      if (!html.includes(`${BASE_PATH}skill/${entry.name}/`)) {
        problems.push(`${base}: home page does not link every skill (missing ${entry.name})`);
        break;
      }
    }
  }
  const catalogPage = await get(new URL("catalog/", base), "html");
  if (catalogPage) {
    const html = catalogPage.toString("utf8");
    for (const entry of entries) {
      if (!html.includes(`${BASE_PATH}skill/${entry.name}/`)) {
        problems.push(`${new URL("catalog/", base)}: catalog page does not link every skill (missing ${entry.name})`);
        break;
      }
    }
  }
  if (home) {
    const stylesheets = stylesheetUrls(home.toString("utf8"));
    if (stylesheets.length === 0) problems.push(`${base}: home page links no stylesheet`);
    for (const url of stylesheets) {
      const mapped = mapPublishedUrl(url, base, `${base} stylesheet`, problems);
      if (mapped) await get(mapped, "css");
    }
  }
  await get(new URL("global.md", base), "text");

  const guideHtml = await get(new URL("guide.html", base), "html");
  if (guideHtml) {
    const html = guideHtml.toString("utf8");
    if (!/http-equiv=["']refresh["']/i.test(html) || !html.includes(`url=${BASE_PATH}catalog/`)) {
      problems.push(`${new URL("guide.html", base)}: body does not redirect to /catalog/`);
    }
  }
  try {
    const guideDir = new URL("guide/", base);
    const res = await fetch(guideDir, { method: "GET", redirect: "manual", signal: AbortSignal.timeout(30_000) });
    await res.body?.cancel();
    if (res.status === 200) problems.push(`${guideDir}: /guide/ must not be a canonical page`);
  } catch (err) {
    problems.push(`GET ${new URL("guide/", base)}: ${(err as Error).message}`);
  }

  const sitemap = await get(new URL("sitemap.xml", base), "xml");
  if (sitemap) {
    const xml = sitemap.toString("utf8");
    if (!xml.includes(`<loc>${PUBLIC_URL}</loc>`)) problems.push("sitemap.xml lacks the canonical root URL");
    for (const entry of entries) {
      if (!xml.includes(`<loc>${PUBLIC_URL}${skillPagePath(entry.name)}</loc>`)) {
        problems.push(`sitemap.xml lacks ${entry.name}`);
        break;
      }
    }
  }
  await get(new URL("robots.txt", base), "text");

  const catalogUrl = new URL("catalog.json", base);
  const catalogBytes = await get(catalogUrl, "json");
  let catalog: SiteCatalogEntry[] = [];
  if (catalogBytes) {
    let rawCatalog: unknown;
    try {
      rawCatalog = JSON.parse(catalogBytes.toString("utf8"));
    } catch (err) {
      problems.push(`${catalogUrl}: not valid JSON (${(err as Error).message})`);
    }
    if (rawCatalog !== undefined && validateAgainst(validateCatalogJson, rawCatalog, "deployed catalog.json", problems)) {
      const parsed = rawCatalog as { skills: SiteCatalogEntry[] };
      catalog = parsed.skills;
      const indexByName = new Map(entries.map((entry) => [entry.name, entry] as const));
      if (catalog.length !== entries.length || catalog.some((entry, i) => entry.name !== entries[i].name)) {
        problems.push("deployed catalog.json does not list the same sorted skills as index.json");
      }
      for (const item of catalog) {
        const indexEntry = indexByName.get(item.name);
        const artifact = artifacts.get(item.name);
        if (!indexEntry) continue;
        if (item.digest !== indexEntry.digest) problems.push(`catalog.json: ${item.name} digest differs from index.json`);
        if (item.files.length === 0 || !item.files.includes(item.skillMdUrl)) {
          problems.push(`catalog.json: ${item.name} files must include SKILL.md`);
        }
        const pageUrl = mapPublishedUrl(item.pageUrl, base, `catalog.json ${item.name} pageUrl`, problems);
        if (pageUrl) {
          const html = await get(pageUrl, "html");
          if (html) {
            const text = html.toString("utf8");
            if (/<script\b/i.test(text)) problems.push(`${pageUrl}: page contains a script tag`);
            if (!text.includes(item.pageUrl)) problems.push(`${pageUrl}: page lacks its canonical URL`);
            if (!text.includes(item.digest)) problems.push(`${pageUrl}: page lacks its digest`);
            if (!text.includes(item.source)) problems.push(`${pageUrl}: page lacks its source`);
          }
        }
        for (const rawUrl of item.files) {
          const url = mapPublishedUrl(rawUrl, base, `catalog.json ${item.name} file`, problems);
          if (!url) continue;
          const bytes = await get(url, rawUrl.endsWith("/SKILL.md") ? "skill-md" : "text");
          if (!bytes || !artifact) continue;
          let rel: string;
          try {
            rel = decodeURIComponent(url.pathname.slice(base.pathname.length));
          } catch (err) {
            problems.push(`catalog.json: ${item.name} file URL has invalid encoding (${(err as Error).message})`);
            continue;
          }
          const prefix = `skill/${item.name}/`;
          if (!rel.startsWith(prefix)) {
            problems.push(`catalog.json: ${item.name} file URL leaves the skill directory: ${rawUrl}`);
            continue;
          }
          const filePath = rel.slice(prefix.length);
          const original = artifact.files.find((file) => file.path === filePath);
          if (!original) problems.push(`catalog.json: ${item.name} file ${rawUrl} is not in the artifact`);
          else if (Buffer.compare(bytes, original.data) !== 0) problems.push(`raw file ${rawUrl} differs from the artifact bytes`);
        }
      }
    }
  }

  const expectedVersion = pluginVersion(sha256(indexBytes));
  const marketplaceUrl = new URL(MARKETPLACE_FILE, base);
  const marketplaceBytes = await get(marketplaceUrl, "json");
  if (marketplaceBytes) {
    let rawMarketplace: unknown;
    try {
      rawMarketplace = JSON.parse(marketplaceBytes.toString("utf8"));
    } catch (err) {
      problems.push(`${marketplaceUrl}: not valid JSON (${(err as Error).message})`);
    }
    if (rawMarketplace !== undefined && validateAgainst(validateMarketplaceJson, rawMarketplace, "deployed marketplace.json", problems)) {
      const marketplace = rawMarketplace as Marketplace;
      if (marketplace.version !== expectedVersion) problems.push("deployed marketplace.json version does not match the locked content digest");
      const plugin = marketplace.plugins.find((entry) => entry.name === PLUGIN_NAME) ?? marketplace.plugins[0];
      if (!plugin) problems.push("deployed marketplace.json has no plugin entry");
      else {
        if (plugin.version !== expectedVersion) problems.push("deployed marketplace.json plugin version does not match the locked content digest");
        if (plugin.name !== PLUGIN_NAME) problems.push(`deployed marketplace.json plugin name should be ${PLUGIN_NAME}`);
        if (!plugin.source.url.startsWith(PUBLIC_URL)) problems.push("deployed marketplace.json archive URL does not use the public origin");
        const match = plugin.source.url.slice(PUBLIC_URL.length).match(new RegExp(`^${PLUGIN_STABLE_DIR}/([a-f0-9]{64})/t128n-skills-claude\\.zip$`));
        if (!match) problems.push("deployed marketplace.json archive URL is not a content-addressed Claude package path");
        else if (match[1] !== plugin.source.sha256) problems.push("deployed marketplace.json archive URL digest differs from sha256");
        const archiveUrl = mapPublishedUrl(plugin.source.url, base, "marketplace archive URL", problems);
        if (archiveUrl) {
          const archiveBytes = await get(archiveUrl, "zip");
          if (archiveBytes && sha256(archiveBytes).slice("sha256:".length) !== plugin.source.sha256) {
            problems.push("deployed marketplace.json sha256 does not match the downloaded archive");
          }
        }
      }
    }
  }

  for (const pkg of PLUGIN_PACKAGES) {
    const stableUrl = new URL(`${PLUGIN_STABLE_DIR}/${pkg.filename}`, base);
    const stable = await get(stableUrl, "zip");
    if (!stable) continue;
    const hex = sha256(stable).slice("sha256:".length);
    const root = await get(new URL(pkg.filename, base), "zip");
    if (root && Buffer.compare(root, stable) !== 0) problems.push(`${pkg.filename}: root package differs from the stable package`);
    const immutableUrl = new URL(`${PLUGIN_STABLE_DIR}/${hex}/${pkg.filename}`, base);
    const immutable = await get(immutableUrl, "zip");
    if (immutable && Buffer.compare(immutable, stable) !== 0) problems.push(`${immutableUrl}: differs from the stable package`);
    const manifestUrl = new URL(`${PLUGIN_STABLE_DIR}/${pkg.manifestPath}`, base);
    const manifestBytes = await get(manifestUrl, "json");
    if (manifestBytes) {
      let rawManifest: unknown;
      try {
        rawManifest = JSON.parse(manifestBytes.toString("utf8"));
      } catch (err) {
        problems.push(`${manifestUrl}: not valid JSON (${(err as Error).message})`);
      }
      if (rawManifest !== undefined && validateAgainst(validatePluginJson, rawManifest, `deployed ${pkg.manifestPath}`, problems)) {
        const manifest = rawManifest as { name?: unknown; version?: unknown };
        if (manifest.name !== PLUGIN_NAME) problems.push(`${manifestUrl}: wrong plugin name`);
        if (manifest.version !== expectedVersion) problems.push(`${manifestUrl}: version does not match the locked content digest`);
      }
      const immutableManifestUrl = new URL(`${PLUGIN_STABLE_DIR}/${hex}/${pkg.manifestPath}`, base);
      const immutableManifest = await get(immutableManifestUrl, "json");
      if (immutableManifest && Buffer.compare(immutableManifest, manifestBytes) !== 0) {
        problems.push(`${immutableManifestUrl}: differs from the published manifest`);
      }
    }
  }
  return problems;
}
