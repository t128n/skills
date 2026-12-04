#!/usr/bin/env bun
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, normalize, resolve } from "node:path";
import Ajv2020 from "ajv/dist/2020";
import ts from "typescript";
import configSchema from "../schemas/skills.config.schema.json" with { type: "json" };
import lockSchema from "../schemas/skills.lock.schema.json" with { type: "json" };

const NON_CODE_LANGS = new Set(["sh", "bash", "text", "output", "console", "pseudo"]);

interface Heading {
  level: number;
  raw: string;
  anchor: string;
  line: number;
}

interface CodeBlock {
  lang: string;
  content: string;
  line: number;
}

/** Convert a Markdown heading to a GitHub-style anchor slug. */
export function slugify(heading: string): string {
  return heading
    .trim()
    .toLowerCase()
    .replace(/[`*_~]/g, "")
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, "-");
}

/** Extract headings and fenced code blocks from Markdown text. */
function parseMarkdown(text: string): { headings: Heading[]; codeBlocks: CodeBlock[] } {
  const headings: Heading[] = [];
  const codeBlocks: CodeBlock[] = [];
  const lines = text.split("\n");
  let inFence = false;
  let fenceLang = "";
  let fenceStart = 0;
  let fenceLines: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const fenceMatch = line.match(/^\s*```(\S*)\s*$/);
    if (fenceMatch) {
      if (!inFence) {
        inFence = true;
        fenceLang = fenceMatch[1];
        fenceStart = i + 1;
        fenceLines = [];
      } else {
        codeBlocks.push({ lang: fenceLang, content: fenceLines.join("\n"), line: fenceStart });
        inFence = false;
      }
      continue;
    }
    if (inFence) {
      fenceLines.push(line);
      continue;
    }
    const headingMatch = line.match(/^(#{1,6})\s+(.+?)\s*$/);
    if (headingMatch) {
      headings.push({
        level: headingMatch[1].length,
        raw: headingMatch[2],
        anchor: slugify(headingMatch[2]),
        line: i + 1,
      });
    }
  }
  return { headings, codeBlocks };
}

/** Strip fenced code blocks and headings so inline checks only inspect prose. */
function stripFencesAndHeadings(text: string): string {
  const out: string[] = [];
  let inFence = false;
  for (const line of text.split("\n")) {
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (!inFence && !/^#{1,6}\s+/.test(line)) {
      out.push(line);
    }
  }
  return out.join("\n");
}

function collectPublicReferenceTargets(root: string): Set<string> {
  const targets = new Set<string>();

  // CLI commands and options from lib/index.ts
  const indexSrc = readFileSync(join(root, "lib", "index.ts"), "utf8");
  const cmdMatch = indexSrc.match(/\[([^\]]+)\]\.includes\(command\)/);
  if (cmdMatch) {
    for (const m of cmdMatch[1].matchAll(/"([^"]+)"/g)) targets.add(m[1]);
  }
  for (const m of indexSrc.matchAll(/["']?([a-z-]+)["']?:\s*\{\s*type:/g)) {
    targets.add(`--${m[1]}`);
  }

  // Package scripts from package.json
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as {
    scripts: Record<string, string>;
  };
  for (const name of Object.keys(pkg.scripts)) targets.add(name);

  // Config and lockfile schema items
  targets.add("external");
  for (const key of Object.keys(configSchema.$defs)) {
    if (key !== "skillName") targets.add(key);
  }
  for (const key of Object.keys(lockSchema.$defs)) {
    targets.add(key);
  }

  return targets;
}

function validateTypeScriptBlock(code: string, where: string, problems: string[]): void {
  const result = ts.transpileModule(code, {
    reportDiagnostics: true,
    compilerOptions: { target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.ESNext, strict: true },
  });
  for (const diag of result.diagnostics ?? []) {
    const msg = ts.flattenDiagnosticMessageText(diag.messageText, "\n");
    problems.push(`${where}: TypeScript error: ${msg}`);
  }
}

export function checkDocs(root: string): { problems: string[]; urls: string[] } {
  const problems: string[] = [];
  const docsDir = join(root, "docs");
  const docFiles = readdirSync(docsDir)
    .filter((f) => f.endsWith(".md"))
    .sort()
    .map((f) => `docs/${f}`);
  const allMdFiles = ["README.md", ...docFiles].filter((rel) => existsSync(join(root, rel)));

  const ajv = new Ajv2020({ allErrors: true });
  const validateConfig = ajv.compile(configSchema);
  const validateLock = ajv.compile(lockSchema);

  const parsed = new Map<string, { text: string; headings: Heading[]; codeBlocks: CodeBlock[] }>();
  for (const rel of allMdFiles) {
    const text = readFileSync(join(root, rel), "utf8");
    parsed.set(rel, { text, ...parseMarkdown(text) });
  }

  // 1. Examples check
  for (const rel of docFiles) {
    const { codeBlocks } = parsed.get(rel)!;
    for (const block of codeBlocks) {
      const where = `${rel}:${block.line}`;
      if (!block.lang) {
        problems.push(`${where}: code block has no language tag`);
        continue;
      }
      if (NON_CODE_LANGS.has(block.lang)) continue;
      if (block.lang === "json") {
        let data: unknown;
        try {
          data = JSON.parse(block.content);
        } catch (err) {
          problems.push(`${where}: invalid JSON: ${(err as Error).message}`);
          continue;
        }
        if (typeof data === "object" && data !== null && "$schema" in data) {
          const schema = (data as { $schema?: unknown }).$schema;
          if (schema === "./schemas/skills.config.schema.json" && !validateConfig(data)) {
            problems.push(`${where}: JSON does not match skills.config.schema.json: ${ajv.errorsText(validateConfig.errors)}`);
          } else if (schema === "./schemas/skills.lock.schema.json" && !validateLock(data)) {
            problems.push(`${where}: JSON does not match skills.lock.schema.json: ${ajv.errorsText(validateLock.errors)}`);
          }
        }
      } else if (block.lang === "ts" || block.lang === "typescript") {
        validateTypeScriptBlock(block.content, where, problems);
      } else {
        problems.push(`${where}: unchecked code block language "${block.lang}"`);
      }
    }
  }

  // 2. Coverage check (Reference entries <-> public items)
  const expectedEntries = collectPublicReferenceTargets(root);
  const refDoc = parsed.get("docs/reference.md");
  const entryAnchors = new Map<string, string>(); // name -> anchor
  if (!refDoc) {
    problems.push("docs/reference.md is missing");
  } else {
    const refEntries = new Map<string, { anchor: string; startLine: number; endLine: number }>();
    const refHeadings = refDoc.headings;
    const totalLines = refDoc.text.split("\n").length;
    for (let i = 0; i < refHeadings.length; i++) {
      const h = refHeadings[i];
      if (h.level === 3) {
        const name = h.raw.replace(/^`(.+)`$/, "$1");
        const endLine = i + 1 < refHeadings.length ? refHeadings[i + 1].line - 1 : totalLines;
        refEntries.set(name, { anchor: h.anchor, startLine: h.line, endLine });
        entryAnchors.set(name, h.anchor);
      }
    }
    for (const item of expectedEntries) {
      if (!refEntries.has(item)) problems.push(`docs/reference.md: missing entry for "${item}"`);
    }
    for (const [name] of refEntries) {
      if (!expectedEntries.has(name)) problems.push(`docs/reference.md: stale entry "${name}" is not a public target`);
    }

    // 3b. Reference -> Learn cross-link check
    const refLines = refDoc.text.split("\n");
    for (const [name, span] of refEntries) {
      const section = refLines.slice(span.startLine - 1, span.endLine).join("\n");
      if (!/\]\(learn\.md#[a-z0-9-]+\)/.test(section)) {
        problems.push(`docs/reference.md:${span.startLine}: entry "${name}" has no link to learn.md`);
      }
    }
  }

  // 3a. Learn & Guides & Quick-starts -> Reference cross-link check
  for (const rel of docFiles) {
    if (rel === "docs/reference.md") continue;
    const prose = stripFencesAndHeadings(parsed.get(rel)!.text);
    // Remove already-linked [`name`](...) before scanning for bare `name`
    const unlinked = prose.replace(/\[`[^`]+`\]\([^)]+\)/g, "");
    for (const [name, anchor] of entryAnchors) {
      const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const re = new RegExp(`\`${escaped}\``);
      if (re.test(unlinked)) {
        problems.push(`${rel}: unlinked mention of \`${name}\` (link to reference.md#${anchor})`);
      }
    }
  }

  // 4. Internal links & anchors check
  const redirectsPath = join(docsDir, "redirects.json");
  const redirects: Record<string, string> = existsSync(redirectsPath)
    ? (JSON.parse(readFileSync(redirectsPath, "utf8")) as Record<string, string>)
    : {};

  for (const rel of allMdFiles) {
    const prose = stripFencesAndHeadings(parsed.get(rel)!.text);
    for (const match of prose.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)) {
      const rawTarget = match[1];
      if (/^(https?:|mailto:)/.test(rawTarget)) continue;
      const [filePart, anchor] = rawTarget.split("#");
      const resolvedFile = filePart
        ? normalize(join(dirname(rel), filePart)).replace(/\\/g, "/")
        : rel;
      if (!existsSync(join(root, resolvedFile))) {
        problems.push(`${rel}: broken link target "${rawTarget}"`);
        continue;
      }
      if (anchor) {
        const targetDoc = parsed.get(resolvedFile);
        const hasAnchor = targetDoc?.headings.some((h) => h.anchor === anchor);
        const redirectKey = `${resolvedFile}#${anchor}`;
        if (!hasAnchor && !(redirectKey in redirects)) {
          problems.push(`${rel}: broken anchor "${rawTarget}"`);
        }
      }
    }
  }

  // 5. URL list & redirects check
  const urls: string[] = [];
  for (const rel of docFiles) {
    urls.push(rel);
    for (const h of parsed.get(rel)!.headings) {
      urls.push(`${rel}#${h.anchor}`);
    }
  }
  const urlSet = new Set(urls);
  const urlsPath = join(docsDir, "urls.json");
  if (existsSync(urlsPath)) {
    const committed = JSON.parse(readFileSync(urlsPath, "utf8")) as string[];
    for (const oldUrl of committed) {
      if (!urlSet.has(oldUrl)) {
        const dest = redirects[oldUrl];
        if (!dest) {
          problems.push(`docs/urls.json: "${oldUrl}" was removed without a redirect in docs/redirects.json`);
        } else if (!urlSet.has(dest)) {
          problems.push(`docs/redirects.json: "${oldUrl}" redirects to "${dest}", which does not exist`);
        }
      }
    }
  } else {
    problems.push("docs/urls.json is missing");
  }

  return { problems, urls };
}

if (import.meta.main) {
  const root = resolve(process.cwd());
  const updateUrls = process.argv.includes("--update-urls");
  const { problems, urls } = checkDocs(root);
  if (updateUrls) {
    writeFileSync(join(root, "docs", "urls.json"), `${JSON.stringify(urls, null, 2)}\n`);
    console.log(`Updated docs/urls.json (${urls.length} URLs)`);
  } else if (problems.length > 0) {
    console.error(`docs:check failed:\n${problems.map((p) => `  - ${p}`).join("\n")}`);
    process.exitCode = 1;
  } else {
    console.log(`docs:check ok (${urls.length} URLs)`);
  }
}
