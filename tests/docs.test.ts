import { describe, expect, test } from "bun:test";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { checkDocs } from "#lib/docs-check.ts";

const REPO_ROOT = resolve(import.meta.dir, "..");

function makeTempDocsRepo(): string {
  const dir = mkdtempSync(join(tmpdir(), "skills-docs-test-"));
  for (const rel of ["package.json", "README.md", "GLOSSARY.md", "LICENSE", "THIRD_PARTY_NOTICES.md"]) {
    cpSync(join(REPO_ROOT, rel), join(dir, rel));
  }
  for (const rel of ["docs", "instructions", "schemas", "lib"]) {
    cpSync(join(REPO_ROOT, rel), join(dir, rel), { recursive: true });
  }
  return dir;
}

describe("docs:check", () => {
  test("passes on the repository documentation", () => {
    const { problems, urls } = checkDocs(REPO_ROOT);
    expect(problems).toEqual([]);
    expect(urls.length).toBeGreaterThan(0);
  });

  test("rejects an unlinked Reference mention in Learn", () => {
    const dir = makeTempDocsRepo();
    try {
      const learnPath = join(dir, "docs", "learn.md");
      writeFileSync(learnPath, `${readFileSync(learnPath, "utf8")}\nUnlinked \`build\` mention.\n`);
      const { problems } = checkDocs(dir);
      expect(problems.some((p) => p.includes("unlinked mention of `build`"))).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("rejects a broken internal anchor", () => {
    const dir = makeTempDocsRepo();
    try {
      const guidesPath = join(dir, "docs", "guides.md");
      writeFileSync(guidesPath, `${readFileSync(guidesPath, "utf8")}\nSee [missing](learn.md#does-not-exist).\n`);
      const { problems } = checkDocs(dir);
      expect(problems.some((p) => p.includes('broken anchor "learn.md#does-not-exist"'))).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("rejects a removed URL without a redirect, and accepts it once redirected", () => {
    const dir = makeTempDocsRepo();
    try {
      const urlsPath = join(dir, "docs", "urls.json");
      const urls = JSON.parse(readFileSync(urlsPath, "utf8")) as string[];
      urls.push("docs/learn.md#old-heading");
      writeFileSync(urlsPath, `${JSON.stringify(urls, null, 2)}\n`);

      expect(checkDocs(dir).problems.some((p) => p.includes("docs/learn.md#old-heading"))).toBe(true);

      mkdirSync(join(dir, "docs"), { recursive: true });
      writeFileSync(
        join(dir, "docs", "redirects.json"),
        JSON.stringify({ "docs/learn.md#old-heading": "docs/learn.md#skill" }, null, 2),
      );
      expect(checkDocs(dir).problems).toEqual([]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("rejects an invalid JSON example against skills.config.schema.json", () => {
    const dir = makeTempDocsRepo();
    try {
      const guidesPath = join(dir, "docs", "guides.md");
      writeFileSync(
        guidesPath,
        `${readFileSync(guidesPath, "utf8")}\n\`\`\`json\n{\n  "$schema": "./schemas/skills.config.schema.json",\n  "external": [{"bad": true}]\n}\n\`\`\`\n`,
      );
      const { problems } = checkDocs(dir);
      expect(problems.some((p) => p.includes("skills.config.schema.json"))).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
