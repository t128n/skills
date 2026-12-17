import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseFrontmatter } from "#lib/frontmatter.ts";
import { type SkillRegistry } from "#lib/registry.ts";
import { siteUrl } from "#lib/catalog.ts";
import { compare, fail, safeRelativePath, sha256 } from "#lib/utils.ts";

export const PLUGIN_NAME = "t128n-skills";
export const PLUGIN_STABLE_DIR = `plugins/${PLUGIN_NAME}`;
export const MARKETPLACE_FILE = "marketplace.json";

export interface PluginPackage {
  key: "chatgpt" | "claude";
  filename: string;
  manifestPath: string;
  sourceManifest: string;
}

export const PLUGIN_PACKAGES: PluginPackage[] = [
  { key: "chatgpt", filename: "t128n-skills-chatgpt.zip", manifestPath: "plugin.json", sourceManifest: "plugin.json" },
  { key: "claude", filename: "t128n-skills-claude.zip", manifestPath: ".claude-plugin/plugin.json", sourceManifest: ".claude-plugin/plugin.json" },
];

export interface PublishedPlugin {
  key: "chatgpt" | "claude";
  filename: string;
  manifestPath: string;
  manifest: string;
  bytes: Buffer;
  /** 64 lowercase hex characters: SHA-256 of the archive bytes. */
  sha256: string;
  immutableZipPath: string;
  immutableManifestPath: string;
  stableZipPath: string;
  stableManifestPath: string;
}

export interface MarketplaceSource {
  source: "archive";
  url: string;
  sha256: string;
}

export interface MarketplacePackageEntry {
  name: string;
  displayName?: string;
  description: string;
  version: string;
  source: MarketplaceSource;
}

export interface Marketplace {
  name: string;
  owner: Record<string, unknown>;
  description?: string;
  version: string;
  plugins: MarketplacePackageEntry[];
}

export interface PluginOutput {
  version: string;
  packages: Record<"chatgpt" | "claude", PublishedPlugin>;
  marketplace: Marketplace;
  marketplaceJson: string;
}

/** The content digest that drives the published plugin version. */
export function pluginContentDigest(registry: SkillRegistry): string {
  return sha256(Buffer.from(registry.toIndexJson()));
}

/** Derive a valid, deterministic version that changes with the locked content. */
export function pluginVersion(digest: string): string {
  if (!/^sha256:[a-f0-9]{64}$/.test(digest)) fail(`invalid content digest ${JSON.stringify(digest)}`);
  return `0.0.0-sha256-${digest.slice("sha256:".length)}`;
}

/** Keep the original instructions and resources; normalize only an explicitly aliased name. */
export function pluginSkillMd(data: Buffer, name: string): Buffer {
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

function readSourceJson(relativePath: string): Record<string, unknown> {
  const text = readFileSync(new URL(`../${relativePath}`, import.meta.url), "utf8");
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch (err) {
    fail(`${relativePath}: invalid JSON (${(err as Error).message})`);
  }
  if (typeof data !== "object" || data === null || Array.isArray(data)) fail(`${relativePath}: expected a JSON object`);
  return data as Record<string, unknown>;
}

export function publishedManifest(sourceManifestPath: string, version: string): string {
  const data = readSourceJson(sourceManifestPath);
  if (data.name !== PLUGIN_NAME) fail(`${sourceManifestPath}: name must be ${JSON.stringify(PLUGIN_NAME)}`);
  data.version = version;
  return JSON.stringify(data, null, 2) + "\n";
}

function buildPluginZips(
  packages: Array<{ filename: string; manifestPath: string; manifest: string }>,
  entries: Array<{ path: string; data: string; executable: boolean }>,
): Map<string, Buffer> {
  const dir = mkdtempSync(join(tmpdir(), "skills-plugins-"));
  try {
    const result = spawnSync("python3", [fileURLToPath(new URL("./plugin-zip.py", import.meta.url)), dir], {
      input: JSON.stringify({ packages: packages.map((p) => [p.filename, p.manifestPath, p.manifest]), entries }),
      encoding: "utf8",
    });
    if (result.error) fail(`could not build plugin ZIPs (Python 3 required): ${result.error.message}`);
    if (result.status !== 0) fail(`plugin ZIP build failed: ${result.stderr.trim() || result.signal}`);
    const built = new Map<string, Buffer>();
    for (const pkg of packages) built.set(pkg.filename, readFileSync(join(dir, pkg.filename)));
    return built;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

export function verifyPluginZip(
  zipPath: string,
  manifestPath: string,
  manifest: string,
  expected: Map<string, { data: Buffer; executable: boolean }>,
): string[] {
  const files = Object.fromEntries(
    [...expected].map(([path, entry]) => [path, { sha256: sha256(entry.data).slice("sha256:".length), executable: entry.executable }]),
  );
  const result = spawnSync("python3", [fileURLToPath(new URL("./plugin-verify.py", import.meta.url))], {
    input: JSON.stringify({
      path: zipPath,
      manifest_path: manifestPath,
      manifest_sha256: sha256(Buffer.from(manifest, "utf8")).slice("sha256:".length),
      files,
    }),
    encoding: "utf8",
  });
  if (result.error) return [`could not verify plugin ZIP ${zipPath} (Python 3 required): ${result.error.message}`];
  if (result.status !== 0) return [`plugin ZIP verification failed for ${zipPath}: ${result.stderr.trim() || result.signal}`];
  try {
    const problems = JSON.parse(result.stdout) as unknown;
    if (!Array.isArray(problems) || problems.some((p) => typeof p !== "string")) {
      return [`plugin ZIP verification returned invalid output for ${zipPath}`];
    }
    return problems as string[];
  } catch (err) {
    return [`plugin ZIP verification returned invalid JSON for ${zipPath}: ${(err as Error).message}`];
  }
}

export function writeFileBelow(root: string, relativePath: string, data: string | Uint8Array): void {
  const full = join(root, relativePath);
  // Paths are derived from package filenames, manifest paths and hex digests.
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, data);
}

/** Generate plugin archives, published manifests and the hosted Claude marketplace manifest. */
export function generatePlugins(outDir: string, registry: SkillRegistry): PluginOutput {
  const version = pluginVersion(pluginContentDigest(registry));
  const manifests = new Map<PluginPackage["key"], string>();
  for (const pkg of PLUGIN_PACKAGES) manifests.set(pkg.key, publishedManifest(pkg.sourceManifest, version));

  const entries = registry.all().flatMap((skill) =>
    [...skill.files].sort((a, b) => compare(a.path, b.path)).map((file) => ({
      path: safeRelativePath(`skills/${skill.name}/${file.path}`, "plugin entry"),
      data: (file.path === "SKILL.md" ? pluginSkillMd(file.data, skill.name) : file.data).toString("base64"),
      executable: file.executable,
    })),
  );
  const zips = buildPluginZips(
    PLUGIN_PACKAGES.map((pkg) => ({
      filename: pkg.filename,
      manifestPath: pkg.manifestPath,
      manifest: manifests.get(pkg.key)!,
    })),
    entries,
  );

  const packages = {} as Record<"chatgpt" | "claude", PublishedPlugin>;
  for (const pkg of PLUGIN_PACKAGES) {
    const bytes = zips.get(pkg.filename)!;
    const digest = sha256(bytes);
    const hex = digest.slice("sha256:".length);
    const manifest = manifests.get(pkg.key)!;
    const immutableZipPath = `${PLUGIN_STABLE_DIR}/${hex}/${pkg.filename}`;
    const immutableManifestPath = `${PLUGIN_STABLE_DIR}/${hex}/${pkg.manifestPath}`;
    const stableZipPath = `${PLUGIN_STABLE_DIR}/${pkg.filename}`;
    const stableManifestPath = `${PLUGIN_STABLE_DIR}/${pkg.manifestPath}`;
    writeFileBelow(outDir, pkg.filename, bytes);
    writeFileBelow(outDir, immutableZipPath, bytes);
    writeFileBelow(outDir, stableZipPath, bytes);
    writeFileBelow(outDir, immutableManifestPath, manifest);
    writeFileBelow(outDir, stableManifestPath, manifest);
    packages[pkg.key] = {
      key: pkg.key,
      filename: pkg.filename,
      manifestPath: pkg.manifestPath,
      manifest,
      bytes,
      sha256: hex,
      immutableZipPath,
      immutableManifestPath,
      stableZipPath,
      stableManifestPath,
    };
  }

  const template = readSourceJson(".claude-plugin/marketplace.json");
  if (typeof template.name !== "string" || typeof template.owner !== "object" || template.owner === null) {
    fail(".claude-plugin/marketplace.json: needs string name and object owner");
  }
  const claude = packages.claude;
  const pluginManifest = JSON.parse(claude.manifest) as { name?: unknown; displayName?: unknown; description?: unknown };
  const marketplace: Marketplace = {
    name: template.name,
    owner: template.owner as Record<string, unknown>,
    ...(typeof template.description === "string" ? { description: template.description } : {}),
    version,
    plugins: [
      {
        name: typeof pluginManifest.name === "string" ? pluginManifest.name : PLUGIN_NAME,
        ...(typeof pluginManifest.displayName === "string" ? { displayName: pluginManifest.displayName } : {}),
        description: typeof pluginManifest.description === "string" ? pluginManifest.description : "Agent skill collection",
        version,
        source: {
          source: "archive",
          url: siteUrl(claude.immutableZipPath),
          sha256: claude.sha256,
        },
      },
    ],
  };
  const marketplaceJson = JSON.stringify(marketplace, null, 2) + "\n";
  writeFileBelow(outDir, MARKETPLACE_FILE, marketplaceJson);
  return { version, packages, marketplace, marketplaceJson };
}
