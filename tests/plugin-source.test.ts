import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { readTarGz } from "#lib/archive.ts";
import { build } from "#lib/build.ts";
import { parseConfig } from "#lib/config.ts";
import { checkSkillReferences } from "#lib/references.ts";
import type { Context } from "#lib/context.ts";
import type { Published } from "#lib/registry.ts";
import { updateLock } from "#lib/update.ts";
import { cleanupAll, GitHost, makeProject, muteConsole } from "./helpers.ts";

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

function gitContext(host: GitHost): Context {
  const ctx = host.context();
  contexts.push(ctx);
  return ctx;
}

const config = {
  source: "cursor/plugins",
  plugin: "pstack",
  renames: { tdd: "pstack-tdd", teach: "pstack-teach" },
};

function pluginFixture(): Record<string, string> {
  return {
    "pstack/skills/tdd/SKILL.md":
      '---\nname: tdd\ndescription: "Test first. Use for /tdd."\n---\n\n# Test\n\nSee [teach](../teach/SKILL.md) and /teach. Use **teach** skill and `tdd`.\n',
    "pstack/skills/teach/SKILL.md": '---\nname: teach\ndescription: "Explain things."\n---\n\n# Teach\n\nRuns [how](../how/SKILL.md).\n',
    "pstack/skills/how/SKILL.md": '---\nname: how\ndescription: "Explain code."\n---\n\n# How\n',
    "pstack/skills/poteto-mode/SKILL.md":
      '---\nname: poteto-mode\ndescription: "Rigorous mode."\n---\n\n# Poteto mode\n\nRead the [guide](../../docs/guide/01-setup.md) and [test first](../tdd/SKILL.md).\n',
    "pstack/skills/poteto-mode/worker.md": "Worker rules.\n",
    "pstack/skills/poteto-mode/playbooks/feature.md": "See [test first](../../tdd/SKILL.md).\n",
    "pstack/skills/poteto-help/SKILL.md":
      '---\nname: poteto-help\ndescription: "Help choosing a skill."\n---\n\n# Help\n\nRead [guide](../../docs/guide/01-setup.md), [sicko](../../agents/comment-sicko.md), [readme](../../README.md), and [teach](../teach/SKILL.md).\n',
    "pstack/docs/guide/01-setup.md":
      "# Setup\n\nRead [test first](../../skills/tdd/SKILL.md), [feature](../../skills/poteto-mode/playbooks/feature.md), and [asset](../../assets/logo.png).\n",
    "pstack/agents/comment-sicko.md": "# Comment sicko\n",
    "pstack/README.md": "# pstack\n\nRead [test first](./skills/tdd/SKILL.md).\n",
    "pstack/LICENSE": "MIT License\n",
    "pstack/plugin.json": '{"name":"pstack","version":"1.2.3"}',
    "pstack/automations/benny/skills/setup-benny/SKILL.md": '---\nname: setup-benny\ndescription: "Not part of pstack skills."\n---\n\n# Benny\n',
  };
}

function entry(index: { skills: Array<{ name: string; type: string; url: string; description: string }> }, name: string) {
  return index.skills.find((skill) => skill.name === name);
}

function archiveText(files: Awaited<ReturnType<typeof readTarGz>>, path: string): string {
  const file = files.find((item) => item.path === path);
  if (!file) throw new Error(`missing ${path}`);
  return file.data.toString("utf8");
}

describe("plugin sources", () => {
  test("accepts a plugin source and rejects unsafe paths or no-op renames", () => {
    expect(parseConfig({ external: [config] }).external).toHaveLength(1);
    expect(() => parseConfig({ external: [{ ...config, plugin: "../pstack" }] })).toThrow(/unsafe/);
    expect(() => parseConfig({ external: [{ ...config, renames: { tdd: "tdd" } }] })).toThrow(/itself/);
  });

  test("requires an Agent Plugins manifest at the plugin root", async () => {
    const host = new GitHost();
    const files = pluginFixture();
    delete files["pstack/plugin.json"];
    host.commit("cursor/plugins", files);
    const { paths } = makeProject({ config: { external: [config] } });
    await expect(updateLock(paths, gitContext(host), "resolve")).rejects.toThrow(/no plugin\.json manifest/);
  });

  test("resolves the whole plugin tree as one pinned unit", async () => {
    const host = new GitHost();
    const sha = host.commit("cursor/plugins", pluginFixture());
    const { paths } = makeProject({ config: { external: [config] } });
    const ctx = gitContext(host);

    await updateLock(paths, ctx, "resolve");
    const lock = JSON.parse(readFileSync(paths.lock, "utf8")) as Record<string, { commit: string }>;
    expect(Object.keys(lock).filter((key) => key !== "$schema").sort()).toEqual([
      "cursor/plugins#how",
      "cursor/plugins#poteto-help",
      "cursor/plugins#poteto-mode",
      "cursor/plugins#tdd",
      "cursor/plugins#teach",
    ]);
    for (const key of Object.keys(lock).filter((item) => item !== "$schema")) expect(lock[key].commit).toBe(sha);

    await build(paths, ctx);
    const index = JSON.parse(readFileSync(join(paths.outDir, "index.json"), "utf8"));
    const tdd = entry(index, "pstack-tdd");
    expect(tdd).toBeDefined();
    expect(entry(index, "poteto-mode")!.description).toContain(`[source: https://github.com/cursor/plugins/tree/${sha}/pstack/skills/poteto-mode]`);
    expect(entry(index, "teach")).toBeUndefined();
    expect(entry(index, "tdd")).toBeUndefined();
    expect(entry(index, "setup-benny")).toBeUndefined();

    const tddText = readFileSync(join(paths.outDir, "pstack-tdd/SKILL.md"), "utf8");
    expect(tddText).toContain("name: pstack-tdd\n");
    expect(tddText).toContain("[teach](../pstack-teach/SKILL.md)");
    expect(tddText).toContain("and /pstack-teach");
    expect(tddText).toContain("**pstack-teach** skill");
    expect(tddText).toContain("`pstack-tdd`");
    expect(tddText).not.toContain("/teach");

    const helpText = readFileSync(join(paths.outDir, "poteto-help/SKILL.md"), "utf8");
    for (const upstream of ["docs/guide/01-setup.md", "agents/comment-sicko.md", "README.md"]) {
      expect(helpText).toContain(`https://github.com/cursor/plugins/blob/${sha}/pstack/${upstream}`);
    }
    expect(helpText).toContain("(../pstack-teach/SKILL.md)");

    const modeFiles = await readTarGz(readFileSync(join(paths.outDir, "poteto-mode.tar.gz")), "poteto-mode");
    const pathsInArchive = modeFiles.map((file) => file.path);
    for (const expected of ["SKILL.md", "worker.md", "playbooks/feature.md"]) expect(pathsInArchive).toContain(expected);
    for (const absent of ["docs/guide/01-setup.md", "agents/comment-sicko.md", "README.md", "AGENTS.md"]) {
      expect(pathsInArchive).not.toContain(absent);
    }

    const modeSkill = archiveText(modeFiles, "SKILL.md");
    expect(modeSkill).toContain(`https://github.com/cursor/plugins/blob/${sha}/pstack/docs/guide/01-setup.md`);
    expect(modeSkill).toContain("(../pstack-tdd/SKILL.md)");
    const playbook = archiveText(modeFiles, "playbooks/feature.md");
    expect(playbook).toContain("(../../pstack-tdd/SKILL.md)");
  });

  test("rejects dangling cross-skill references", async () => {
    const host = new GitHost();
    const files = pluginFixture();
    files["pstack/skills/poteto-mode/SKILL.md"] += "\nSee [ghost](../ghost/SKILL.md).\n";
    host.commit("cursor/plugins", files);
    const { paths } = makeProject({ config: { external: [config] } });
    const ctx = gitContext(host);
    await expect(updateLock(paths, ctx, "resolve")).rejects.toThrow(/dangling reference "\.\.\/ghost\/SKILL\.md"/);
  });

  test("checkSkillReferences accepts sibling links and reports missing targets", () => {
    const skill = (name: string, body: string): Published => ({
      name,
      type: "skill-md",
      description: "d",
      bytes: Buffer.from(body),
      files: [{ path: "SKILL.md", data: Buffer.from(body), executable: false }],
      source: { label: "test" },
    });
    const ok = checkSkillReferences([skill("one", "See [two](../two/SKILL.md).\n"), skill("two", "# Two\n")]);
    expect(ok).toEqual([]);
    const bad = checkSkillReferences([skill("one", "See [gone](../gone/SKILL.md).\n")]);
    expect(bad).toEqual(['one/SKILL.md: dangling reference "../gone/SKILL.md"']);
  });
});
