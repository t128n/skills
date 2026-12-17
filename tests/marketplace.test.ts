import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { build } from "#lib/build.ts";
import { MARKETPLACE_FILE, PLUGIN_NAME, PLUGIN_STABLE_DIR } from "#lib/plugins.ts";
import { PUBLIC_URL, WELL_KNOWN } from "#lib/constants.ts";
import { createContext, type Context } from "#lib/context.ts";
import { sha256 } from "#lib/utils.ts";
import { verifyDist } from "#lib/verify.ts";
import { cleanupAll, FAST_HTTP, makeProject, muteConsole, skillMd } from "./helpers.ts";

let unmute: () => void;
const contexts: Context[] = [];

beforeEach(() => {
  unmute = muteConsole();
});

afterEach(() => {
  unmute();
  while (contexts.length > 0) contexts.pop()!.tmp.cleanup();
  cleanupAll();
});

function httpContext(): Context {
  const ctx = createContext({ http: FAST_HTTP });
  contexts.push(ctx);
  return ctx;
}

const skills = {
  "multi/SKILL.md": skillMd("multi", "Multi skill."),
  "multi/ref.md": "ref\n",
  "solo/SKILL.md": skillMd("solo", "Solo skill."),
};

const readJson = (path: string) => JSON.parse(readFileSync(path, "utf8"));
const marketplaceOf = (siteDir: string) => readJson(join(siteDir, MARKETPLACE_FILE));
const versionFor = (siteDir: string) =>
  `0.0.0-sha256-${sha256(readFileSync(join(siteDir, WELL_KNOWN, "index.json"))).slice("sha256:".length)}`;

function zipEntries(zipPath: string): string[] {
  const result = spawnSync(
    "python3",
    ["-c", "import json, sys, zipfile\nwith zipfile.ZipFile(sys.argv[1]) as z:\n assert z.testzip() is None\n print(json.dumps(sorted(z.namelist())))", zipPath],
    { encoding: "utf8" },
  );
  expect(result.stderr).toBe("");
  expect(result.status).toBe(0);
  return JSON.parse(result.stdout) as string[];
}

describe("hosted marketplace and plugin archives", () => {
  test("emits synchronized marketplace manifest, immutable archives and stable current paths", async () => {
    const { paths } = makeProject({ skills });
    await build(paths, httpContext());
    expect(await verifyDist(paths.dist)).toEqual([]);

    const version = versionFor(paths.siteDir);
    const marketplace = marketplaceOf(paths.siteDir);
    expect(marketplace.version).toBe(version);
    expect(marketplace.name).toBe("t128n");
    expect(marketplace.owner).toEqual({ name: "t128n" });
    expect(marketplace.plugins).toHaveLength(1);
    const plugin = marketplace.plugins[0];
    expect(plugin.name).toBe(PLUGIN_NAME);
    expect(plugin.displayName).toBe("t128n skills");
    expect(plugin.version).toBe(version);
    expect(plugin.source.source).toBe("archive");

    const claudeStable = readFileSync(join(paths.siteDir, PLUGIN_STABLE_DIR, "t128n-skills-claude.zip"));
    const claudeHex = sha256(claudeStable).slice("sha256:".length);
    expect(plugin.source.sha256).toBe(claudeHex);
    expect(plugin.source.url).toBe(`${PUBLIC_URL}${PLUGIN_STABLE_DIR}/${claudeHex}/t128n-skills-claude.zip`);
    expect(readFileSync(join(paths.siteDir, PLUGIN_STABLE_DIR, `${claudeHex}/t128n-skills-claude.zip`)).equals(claudeStable)).toBe(true);
    expect(readFileSync(join(paths.siteDir, "t128n-skills-claude.zip")).equals(claudeStable)).toBe(true);

    const chatgptStable = readFileSync(join(paths.siteDir, PLUGIN_STABLE_DIR, "t128n-skills-chatgpt.zip"));
    const chatgptHex = sha256(chatgptStable).slice("sha256:".length);
    expect(readFileSync(join(paths.siteDir, PLUGIN_STABLE_DIR, `${chatgptHex}/t128n-skills-chatgpt.zip`)).equals(chatgptStable)).toBe(true);
    expect(readFileSync(join(paths.siteDir, "t128n-skills-chatgpt.zip")).equals(chatgptStable)).toBe(true);
    expect(readdirSync(join(paths.siteDir, PLUGIN_STABLE_DIR), { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && /^[a-f0-9]{64}$/.test(entry.name))
      .map((entry) => entry.name)
      .sort()).toEqual([chatgptHex, claudeHex].sort());

    for (const [manifestPath, hex, zipFile] of [
      ["plugin.json", chatgptHex, "t128n-skills-chatgpt.zip"],
      [".claude-plugin/plugin.json", claudeHex, "t128n-skills-claude.zip"],
    ] as const) {
      const stableManifestPath = join(paths.siteDir, PLUGIN_STABLE_DIR, manifestPath);
      const immutableManifestPath = join(paths.siteDir, PLUGIN_STABLE_DIR, hex, manifestPath);
      const stableManifest = readFileSync(stableManifestPath);
      expect(readFileSync(immutableManifestPath).equals(stableManifest)).toBe(true);
      const manifest = JSON.parse(stableManifest.toString("utf8"));
      expect(manifest.name).toBe(PLUGIN_NAME);
      if (manifestPath === ".claude-plugin/plugin.json") expect(manifest.displayName).toBe("t128n skills");
      else expect(manifest.extensions["com.openai"].interface.displayName).toBe("t128n skills");
      expect(manifest.version).toBe(version);
      const entries = zipEntries(join(paths.siteDir, PLUGIN_STABLE_DIR, zipFile));
      expect(entries).toContain(manifestPath);
      expect(entries).toContain("skills/multi/SKILL.md");
      expect(entries).toContain("skills/multi/ref.md");
      expect(entries).toContain("skills/solo/SKILL.md");
      for (const entry of entries) expect(entry === manifestPath || entry.startsWith("skills/")).toBe(true);
    }
  });

  test("identical locked inputs produce identical archives, manifests and marketplace", async () => {
    const { paths } = makeProject({ skills });
    const ctx = httpContext();
    await build(paths, ctx);
    const files = [
      MARKETPLACE_FILE,
      `${PLUGIN_STABLE_DIR}/plugin.json`,
      `${PLUGIN_STABLE_DIR}/t128n-skills-chatgpt.zip`,
      `${PLUGIN_STABLE_DIR}/t128n-skills-claude.zip`,
      "t128n-skills-chatgpt.zip",
      "t128n-skills-claude.zip",
    ];
    const first = files.map((file) => readFileSync(join(paths.siteDir, file)));
    await build(paths, ctx);
    files.forEach((file, i) => expect(readFileSync(join(paths.siteDir, file)).equals(first[i])).toBe(true));
  });

  test("content changes move the plugin version and archive digest together", async () => {
    const { paths } = makeProject({ skills });
    const ctx = httpContext();
    await build(paths, ctx);
    const before = marketplaceOf(paths.siteDir);
    const beforeClaude = readFileSync(join(paths.siteDir, PLUGIN_STABLE_DIR, "t128n-skills-claude.zip"));

    writeFileSync(join(paths.skillsDir, "solo/SKILL.md"), skillMd("solo", "Changed skill.", "Changed body.\n"));
    await build(paths, ctx);
    expect(await verifyDist(paths.dist)).toEqual([]);
    const after = marketplaceOf(paths.siteDir);
    expect(after.version).not.toBe(before.version);
    expect(after.plugins[0].version).toBe(after.version);
    expect(after.plugins[0].source.sha256).not.toBe(before.plugins[0].source.sha256);
    expect(after.plugins[0].source.url).toContain(after.plugins[0].source.sha256);
    expect(readFileSync(join(paths.siteDir, PLUGIN_STABLE_DIR, "t128n-skills-claude.zip")).equals(beforeClaude)).toBe(false);
    const manifest = readJson(join(paths.siteDir, PLUGIN_STABLE_DIR, ".claude-plugin/plugin.json"));
    expect(manifest.version).toBe(after.version);
    expect(existsSync(join(paths.siteDir, PLUGIN_STABLE_DIR, before.plugins[0].source.sha256))).toBe(false);
  });

  test("verify rejects a marketplace sha256 that does not match the archive bytes", async () => {
    const { paths } = makeProject({ skills });
    await build(paths, httpContext());
    const marketplacePath = join(paths.siteDir, MARKETPLACE_FILE);
    const marketplace = readJson(marketplacePath);
    marketplace.plugins[0].source.sha256 = "0".repeat(64);
    writeFileSync(marketplacePath, JSON.stringify(marketplace, null, 2));
    const problems = (await verifyDist(paths.dist)).join("\n");
    expect(problems).toContain("archive URL digest differs from sha256");
    expect(problems).toContain("sha256 does not match the published Claude archive");
  });

  test("verify detects manifest schema errors, version drift and archive digest mismatches", async () => {
    const { paths } = makeProject({ skills });
    await build(paths, httpContext());

    const claudeZip = join(paths.siteDir, PLUGIN_STABLE_DIR, "t128n-skills-claude.zip");
    writeFileSync(claudeZip, Buffer.concat([readFileSync(claudeZip), Buffer.from("x")]));
    let problems = (await verifyDist(paths.dist)).join("\n");
    expect(problems).toMatch(/does not match the published Claude archive|differs from the current package|archive URL does not point/);
    expect(problems).toMatch(/version does not match|does not match/);

    const { paths: other } = makeProject({ skills });
    await build(other, httpContext());
    const manifestPath = join(other.siteDir, PLUGIN_STABLE_DIR, "plugin.json");
    const manifest = readJson(manifestPath);
    manifest.version = "9.9.9";
    writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
    problems = (await verifyDist(other.dist)).join("\n");
    expect(problems).toMatch(/version does not match the locked content digest/);
    expect(problems).toMatch(/differs from the current manifest/);

    const marketplacePath = join(other.siteDir, MARKETPLACE_FILE);
    const marketplace = readJson(marketplacePath);
    delete marketplace.owner;
    writeFileSync(marketplacePath, JSON.stringify(marketplace, null, 2));
    problems = (await verifyDist(other.dist)).join("\n");
    expect(problems).toMatch(/invalid manifest schema/);
  });
});
