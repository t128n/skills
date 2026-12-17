import { describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { cleanupAll, REPO_ROOT, tempDir } from "./helpers.ts";

const CLI = join(REPO_ROOT, "instructions", "cli.ts");
const PROFILE = readFileSync(join(REPO_ROOT, "instructions", "global.md"));
const PROFILE_TEXT = PROFILE.toString("utf8");

function envFor(home: string, extra: Record<string, string> = {}): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env, HOME: home, ...extra };
  for (const key of ["CODEX_HOME", "CLAUDE_CONFIG_DIR", "XDG_CONFIG_HOME"]) {
    if (!(key in extra)) delete env[key];
  }
  return env;
}

function run(args: string[], env: NodeJS.ProcessEnv) {
  const result = spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8", env });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

describe("global instructions CLI", () => {
  test("prints the canonical profile byte-for-byte", () => {
    const home = tempDir("instructions-home-");
    const result = run(["--print"], envFor(home));
    expect(result.status).toBe(0);
    expect(result.stdout).toBe(PROFILE_TEXT);
  });

  test("preserves existing content, updates in place, stays idempotent and removes cleanly", () => {
    const dir = tempDir("instructions-path-");
    const target = join(dir, "AGENTS.md");
    const original = "# My rules\n\nKeep my own guidance.\n";
    writeFileSync(target, original);

    const first = run(["--path", target], envFor(dir));
    expect(first.status).toBe(0);
    const installed = readFileSync(target, "utf8");
    expect(installed.startsWith(original)).toBe(true);
    expect(installed).toContain("<!-- t128n-global:start -->");
    expect(installed).toContain("<!-- t128n-global:end -->");
    expect(installed).toContain("Engineering defaults");

    const second = run(["--path", target], envFor(dir));
    expect(second.status).toBe(0);
    expect(second.stdout).toContain("already up to date");
    expect(readFileSync(target, "utf8")).toBe(installed);

    writeFileSync(target, installed.replace("Engineering defaults", "Stale defaults"));
    const updated = run(["--path", target], envFor(dir));
    expect(updated.status).toBe(0);
    expect(updated.stdout).toContain("Updated");
    expect(readFileSync(target, "utf8")).toBe(installed);

    const removed = run(["--path", target, "--remove"], envFor(dir));
    expect(removed.status).toBe(0);
    expect(readFileSync(target, "utf8")).toBe(original);
  });

  test("resolves native agent targets and custom configuration locations", () => {
    const home = tempDir("instructions-agent-");
    expect(run(["--agent", "codex"], envFor(home)).status).toBe(0);
    expect(existsSync(join(home, ".codex", "AGENTS.md"))).toBe(true);

    const codexHome = join(home, "custom-codex");
    const customCodex = run(["--agent", "codex"], envFor(home, { CODEX_HOME: codexHome }));
    expect(customCodex.status).toBe(0);
    expect(existsSync(join(codexHome, "AGENTS.md"))).toBe(true);

    expect(run(["--agent", "claude"], envFor(home)).status).toBe(0);
    expect(existsSync(join(home, ".claude", "CLAUDE.md"))).toBe(true);

    const claudeDir = join(home, "custom-claude");
    expect(run(["--agent", "claude"], envFor(home, { CLAUDE_CONFIG_DIR: claudeDir })).status).toBe(0);
    expect(existsSync(join(claudeDir, "CLAUDE.md"))).toBe(true);

    expect(run(["--agent", "opencode"], envFor(home)).status).toBe(0);
    expect(existsSync(join(home, ".config", "opencode", "AGENTS.md"))).toBe(true);

    const xdg = join(home, "custom-xdg");
    expect(run(["--agent", "opencode"], envFor(home, { XDG_CONFIG_HOME: xdg })).status).toBe(0);
    expect(existsSync(join(xdg, "opencode", "AGENTS.md"))).toBe(true);
  });

  test("rejects malformed markers without overwriting the file", () => {
    const dir = tempDir("instructions-markers-");
    const target = join(dir, "AGENTS.md");
    const broken = "mine\n<!-- t128n-global:start -->\norphan\n";
    writeFileSync(target, broken);
    const result = run(["--path", target], envFor(dir));
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("expected exactly one");
    expect(readFileSync(target, "utf8")).toBe(broken);
  });

  test("requires an explicit target and rejects conflicting flags", () => {
    const home = tempDir("instructions-args-");
    expect(run([], envFor(home)).status).toBe(2);
    expect(run(["--print", "--agent", "codex"], envFor(home)).status).toBe(2);
    expect(run(["--agent", "unknown"], envFor(home)).status).toBe(2);
    expect(run(["--agent", "codex", "--path", join(home, "x.md")], envFor(home)).status).toBe(2);
    mkdirSync(home, { recursive: true });
    expect(run(["--path", join(home, "missing.md"), "--remove"], envFor(home)).status).toBe(1);
  });
});
