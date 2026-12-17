import { type SkillFile } from "#lib/archive.ts";
import { PUBLIC_URL, WELL_KNOWN } from "#lib/constants.ts";
import { artifactPath, type Published, type SkillRegistry } from "#lib/registry.ts";
import { compare, sha256 } from "#lib/utils.ts";

const SCRIPT_EXTENSIONS = new Set([
  ".py", ".sh", ".bash", ".zsh", ".fish", ".ps1", ".bat", ".cmd",
  ".js", ".mjs", ".cjs", ".jsx", ".ts", ".mts", ".cts", ".tsx",
  ".vue", ".svelte", ".rb", ".pl", ".php", ".lua", ".r", ".sql", ".m",
  ".go", ".rs", ".java", ".kt", ".kts", ".scala", ".swift",
  ".c", ".h", ".cc", ".cpp", ".hpp", ".cs",
  ".exe", ".dll", ".so", ".dylib", ".jar", ".wasm",
]);

/** Document-like text files that static hosts serve as text rather than binary assets. */
const TEXT_EXTENSIONS = new Set([
  ".md", ".markdown", ".mdx", ".txt", ".text", ".rst",
  ".json", ".yaml", ".yml", ".toml", ".csv", ".tsv", ".xml", ".css",
]);

/** upload-pages-artifact excludes these directories everywhere, even with include-hidden-files. */
const PAGES_EXCLUDED_SEGMENTS = new Set([".git", ".github"]);

function extensionOf(path: string): string {
  const base = path.slice(path.lastIndexOf("/") + 1);
  const dot = base.lastIndexOf(".");
  return dot > 0 ? base.slice(dot).toLowerCase() : "";
}

/** Files that run code or may run code when an agent follows the skill. */
export function isScriptFile(file: Pick<SkillFile, "path" | "data" | "executable">): boolean {
  return (
    file.executable ||
    /(^|\/)scripts\//.test(file.path) ||
    (file.data[0] === 0x23 && file.data[1] === 0x21) ||
    SCRIPT_EXTENSIONS.has(extensionOf(file.path))
  );
}

/** Exact UTF-8 text bytes safe to serve at /skill/<name>/<file>; scripts and binaries stay in artifacts. */
export function isReadableTextFile(file: SkillFile): boolean {
  if (file.path === "SKILL.md") return true;
  if (file.path.split("/").some((segment) => PAGES_EXCLUDED_SEGMENTS.has(segment))) return false;
  if (isScriptFile(file)) return false;
  if (!TEXT_EXTENSIONS.has(extensionOf(file.path))) return false;
  if (file.data.includes(0)) return false;
  try {
    new TextDecoder("utf-8", { fatal: true }).decode(file.data);
  } catch {
    return false;
  }
  return true;
}

export function readableFiles(skill: Published): SkillFile[] {
  return [...skill.files].filter(isReadableTextFile).sort((a, b) => compare(a.path, b.path));
}

export function siteUrl(path: string): string {
  return `${PUBLIC_URL}${path}`;
}

export function skillPagePath(name: string): string {
  return `skill/${name}/`;
}

export function rawFilePath(name: string, path: string): string {
  return `skill/${name}/${path}`;
}

export function rawFileUrl(name: string, path: string): string {
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  return siteUrl(`skill/${name}/${encoded}`);
}

export interface CatalogEntry {
  name: string;
  description: string;
  pageUrl: string;
  skillMdUrl: string;
  artifactUrl: string;
  digest: string;
  source: string;
  /** Absolute URLs of every readable text file, including SKILL.md, sorted by path. */
  files: string[];
}

export interface Catalog {
  skills: CatalogEntry[];
}

export function catalogEntry(skill: Published): CatalogEntry {
  return {
    name: skill.name,
    description: skill.description,
    pageUrl: siteUrl(skillPagePath(skill.name)),
    skillMdUrl: rawFileUrl(skill.name, "SKILL.md"),
    artifactUrl: siteUrl(`${WELL_KNOWN}/${artifactPath(skill)}`),
    digest: sha256(skill.bytes),
    source: skill.source.label,
    files: readableFiles(skill).map((file) => rawFileUrl(skill.name, file.path)),
  };
}

export function buildCatalog(registry: SkillRegistry): Catalog {
  return { skills: registry.all().map(catalogEntry) };
}

export function catalogJson(registry: SkillRegistry): string {
  return JSON.stringify(buildCatalog(registry), null, 2) + "\n";
}
