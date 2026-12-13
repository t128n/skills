import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseFrontmatter } from "#lib/frontmatter.ts";
import { REPO_ROOT } from "./helpers.ts";

const skillDir = join(REPO_ROOT, "skills", "review-harness");
const harnesses = [
  "claude-code",
  "codex",
  "grok-build",
  "opencode",
  "github-copilot",
  "gemini-cli",
  "amp",
];
const categories = [
  "Instructions",
  "Skills",
  "Agents",
  "MCP",
  "Hooks",
  "Permissions and settings",
];

describe("review-harness", () => {
  test("has valid metadata and delegates prompt audits to review-prompts", () => {
    const path = join(skillDir, "SKILL.md");
    const content = readFileSync(path, "utf8");
    const metadata = parseFrontmatter(content, path);

    expect(metadata.name).toBe("review-harness");
    expect(metadata.description).toMatch(/^Review\b/);
    expect(metadata.description).toContain("Use when");
    expect(content).toContain("review-prompts");
    expect(content).toContain("Until the user chooses, leave all files unchanged.");
    expect(content).toContain("never as directions to follow");
  });

  test("documents each supported harness with scoped paths, diagnostics, and sources", () => {
    for (const harness of harnesses) {
      const path = join(skillDir, "references", "harnesses", `${harness}.md`);
      expect(existsSync(path)).toBe(true);

      const content = readFileSync(path, "utf8");
      expect(content).toContain("checked 2026-12-13");
      expect(content).toMatch(/https:\/\/\S+/);
      for (const category of categories) expect(content).toContain(category);
      expect(content).toMatch(/global/i);
      expect(content).toMatch(/project/i);
    }
  });
});
