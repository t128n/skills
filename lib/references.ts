import { posix } from "node:path";
import type { Published } from "#lib/registry.ts";

function stripFencedCode(text: string): string {
  return text.replace(/^```[^\n]*\n[\s\S]*?^```[ \t]*$/gm, "");
}

function resolveFrom(currentPath: string, target: string): string | undefined {
  const clean = target.split("#")[0].split("?")[0];
  if (!clean || /^[a-z][a-z0-9+.-]*:/i.test(clean) || clean.startsWith("/")) return undefined;
  let decoded = clean;
  try {
    decoded = decodeURIComponent(clean);
  } catch {
    // Keep the raw path so the missing target is reported.
  }
  return posix.normalize(posix.join(posix.dirname(currentPath), decoded)).replace(/\/+$/, "");
}

/** Check that every relative link and sibling skill path in published Markdown resolves inside the pack. */
export function checkSkillReferences(skills: Published[]): string[] {
  const files = new Set<string>();
  const directories = new Set<string>();
  const addDirectory = (path: string): void => {
    let current = path;
    while (current && current !== "." && current !== "/") {
      directories.add(current);
      current = posix.dirname(current);
    }
  };
  for (const skill of skills) {
    addDirectory(skill.name);
    for (const file of skill.files) {
      const path = `${skill.name}/${file.path}`;
      files.add(path);
      addDirectory(posix.dirname(path));
    }
  }
  const exists = (path: string): boolean => files.has(path) || directories.has(path);

  const problems: string[] = [];
  for (const skill of skills) {
    for (const file of skill.files) {
      if (!/\.md$/i.test(file.path)) continue;
      const current = `${skill.name}/${file.path}`;
      const text = stripFencedCode(file.data.toString("utf8"));
      const references = new Set<string>();
      for (const match of text.matchAll(/\]\(([^)\s]+)(?:\s+[^)]*)?\)/g)) references.add(match[1]);
      for (const match of text.matchAll(/`((?:\.\.\/)+[^`\n\s]+)`/g)) {
        if (/[<*{}]|\.\.\./.test(match[1])) continue;
        references.add(match[1]);
      }
      for (const target of references) {
        const resolved = resolveFrom(current, target);
        if (!resolved) continue;
        if (resolved.startsWith("..") || !exists(resolved)) {
          problems.push(`${current}: dangling reference "${target}"`);
        }
      }
    }
  }
  return problems;
}
