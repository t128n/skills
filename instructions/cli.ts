#!/usr/bin/env bun
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";

export const START_MARKER = "<!-- t128n-global:start -->";
export const END_MARKER = "<!-- t128n-global:end -->";
export const AGENTS = ["codex", "claude", "opencode"] as const;
export type Agent = (typeof AGENTS)[number];

const PROFILE_PATH = join(import.meta.dir, "global.md");

const USAGE = `Usage: bunx github:t128n/skills --agent <agent> [--remove]
       bunx github:t128n/skills --path <file> [--remove]
       bunx github:t128n/skills --print

Merge the global engineering instructions into your agent's native user instructions.
Existing content is preserved; the profile lives between marker comments.

Options:
  --agent <name>   Target codex, claude or opencode
  --path <file>    Target an explicit instruction file instead of an agent default
  --print          Print the profile to stdout without writing
  --remove         Remove the profile block from the target
  -h, --help       Show this help

Agents:
  codex     $CODEX_HOME/AGENTS.md or ~/.codex/AGENTS.md
  claude    $CLAUDE_CONFIG_DIR/CLAUDE.md or ~/.claude/CLAUDE.md
  opencode  $XDG_CONFIG_HOME/opencode/AGENTS.md or ~/.config/opencode/AGENTS.md
`;

function homeDir(): string {
  return process.env.HOME || homedir();
}

function envOr(name: string, fallback: string): string {
  const value = process.env[name];
  return value && value.trim() ? value : fallback;
}

/** Resolve the native user-level instruction file for an agent. */
export function targetForAgent(agent: Agent): string {
  const home = homeDir();
  if (agent === "codex") {
    return join(envOr("CODEX_HOME", join(home, ".codex")), "AGENTS.md");
  }
  if (agent === "claude") {
    return join(envOr("CLAUDE_CONFIG_DIR", join(home, ".claude")), "CLAUDE.md");
  }
  return join(envOr("XDG_CONFIG_HOME", join(home, ".config")), "opencode", "AGENTS.md");
}

export function renderBlock(profile: string): string {
  const body = profile.endsWith("\n") ? profile : `${profile}\n`;
  return `${START_MARKER}\n${body}${END_MARKER}`;
}

function markerSpan(text: string): { start: number; end: number } | undefined {
  const starts = text.split(START_MARKER).length - 1;
  const ends = text.split(END_MARKER).length - 1;
  if (starts === 0 && ends === 0) return undefined;
  if (starts !== 1 || ends !== 1) {
    throw new Error(`expected exactly one ${START_MARKER} and one ${END_MARKER} pair`);
  }
  const start = text.indexOf(START_MARKER);
  const end = text.indexOf(END_MARKER);
  if (end < start) throw new Error(`${END_MARKER} appears before ${START_MARKER}`);
  return { start, end: end + END_MARKER.length };
}

/** Insert or replace the managed block, leaving surrounding content untouched. */
export function mergeProfile(existing: string | undefined, block: string): string {
  if (existing === undefined) return `${block}\n`;
  const span = markerSpan(existing);
  if (span) return `${existing.slice(0, span.start)}${block}${existing.slice(span.end)}`;
  if (existing === "") return `${block}\n`;
  let prefix = existing;
  if (!prefix.endsWith("\n")) prefix += "\n";
  if (!prefix.endsWith("\n\n")) prefix += "\n";
  return `${prefix}${block}\n`;
}

/** Remove the managed block and tidy only the newline boundary it occupied. */
export function removeProfile(existing: string): string {
  const span = markerSpan(existing);
  if (!span) return existing;
  const before = existing.slice(0, span.start).replace(/\n+$/, "");
  const after = existing.slice(span.end).replace(/^\n+/, "");
  if (before && after) return `${before}\n\n${after}`;
  if (before) return `${before}\n`;
  return after;
}

function writeAtomic(path: string, data: string): void {
  mkdirSync(dirname(path), { recursive: true });
  const tmp = join(dirname(path), `.${basename(path)}.tmp-${process.pid}`);
  try {
    writeFileSync(tmp, data);
    renameSync(tmp, path);
  } finally {
    rmSync(tmp, { force: true });
  }
}

function readProfile(): string {
  return readFileSync(PROFILE_PATH, "utf8");
}

export async function main(argv: string[]): Promise<number> {
  let values: { agent?: string; path?: string; print?: boolean; remove?: boolean; help?: boolean };
  try {
    ({ values } = parseArgs({
      args: argv,
      options: {
        agent: { type: "string" },
        path: { type: "string" },
        print: { type: "boolean", default: false },
        remove: { type: "boolean", default: false },
        help: { type: "boolean", short: "h", default: false },
      },
      allowPositionals: false,
    }));
  } catch (err) {
    console.error(`error: ${(err as Error).message}\n\n${USAGE}`);
    return 2;
  }

  if (values.help) {
    process.stdout.write(USAGE);
    return 0;
  }

  if (values.print) {
    if (values.agent || values.path || values.remove) {
      console.error("error: --print cannot be combined with --agent, --path or --remove");
      return 2;
    }
    process.stdout.write(readProfile());
    return 0;
  }

  if (values.agent && values.path) {
    console.error("error: choose either --agent or --path, not both");
    return 2;
  }
  if (!values.agent && !values.path) {
    console.error(`error: specify --agent or --path\n\n${USAGE}`);
    return 2;
  }

  let target: string;
  if (values.path) {
    target = resolve(values.path);
  } else {
    if (!AGENTS.includes(values.agent as Agent)) {
      console.error(`error: unknown agent "${values.agent}". Choose one of: ${AGENTS.join(", ")}`);
      return 2;
    }
    target = targetForAgent(values.agent as Agent);
  }

  try {
    if (values.remove) {
      if (!existsSync(target)) {
        console.error(`error: target does not exist: ${target}`);
        return 1;
      }
      const existing = readFileSync(target, "utf8");
      const next = removeProfile(existing);
      if (next === existing) {
        console.log(`No t128n global block found in ${target}`);
        return 0;
      }
      writeAtomic(target, next);
      console.log(`Removed global instructions from ${target}`);
      return 0;
    }

    const block = renderBlock(readProfile());
    const existing = existsSync(target) ? readFileSync(target, "utf8") : undefined;
    const next = mergeProfile(existing, block);
    if (next === existing) {
      console.log(`Global instructions already up to date in ${target}`);
      return 0;
    }
    writeAtomic(target, next);
    console.log(`${existing === undefined ? "Installed" : "Updated"} global instructions in ${target}`);
    return 0;
  } catch (err) {
    console.error(`error: ${(err as Error).message}`);
    return 1;
  }
}

if (import.meta.main) process.exitCode = await main(process.argv.slice(2));
