# Reference

Hand-written reference for every CLI command, CLI option, package script, and configuration schema type in `@t128n/skills`.

## CLI commands

Entry point: `lib/index.ts`.

### `build`

```sh
bun lib/index.ts build
bun run build
```

Generates `dist/` from `skills/`, `skills.config.json`, `skills.lock.json`, and `vendor/sha256/`. Also generates the two web plugin ZIPs using Python 3 (required). Never modifies `skills.lock.json`. Exits with `1` if the lockfile does not match `skills.config.json` or if `dist/` verification fails.

Concept: [Build and resolve](learn.md#build-and-resolve).

### `resolve`

```sh
bun lib/index.ts resolve [--summary-file <path>]
```

Adds missing entries to `skills.lock.json`, drops stale entries, and populates `vendor/sha256/`. Keeps already-pinned entries unchanged. Exits with `1` on network, schema, or validation errors without modifying `skills.lock.json`.

Concept: [Build and resolve](learn.md#build-and-resolve).

### `update`

```sh
bun lib/index.ts update [--summary-file <path>]
```

Re-resolves every dependency in `skills.config.json` to its latest upstream commit or digest and rewrites `skills.lock.json`. Exits with `1` on failure without modifying `skills.lock.json`.

Concept: [Build and resolve](learn.md#build-and-resolve).

### `verify`

```sh
bun lib/index.ts verify [--base-url <url>]
```

Checks `dist/` (or a deployed site when `--base-url` is passed) for `.nojekyll`, stylesheets, pages, `catalog.json`, raw text files, the `/guide.html` redirect, valid `index.json`, sorted unique skill names, valid frontmatter, matching SHA-256 digests, plugin archive integrity, manifest schemas and synchronized marketplace versions. Exits with `1` if any check fails.

Concept: [Skill pack and discovery index](learn.md#skill-pack-and-discovery-index).

## CLI options

### `--summary-file`

```sh
bun lib/index.ts resolve --summary-file summary.md
```

Optional path for `resolve` and `update`. Writes a Markdown summary of added, removed, and updated lockfile entries to `<path>`.

Concept: [Build and resolve](learn.md#build-and-resolve).

### `--base-url`

```sh
bun lib/index.ts verify --base-url https://t128n.github.io/skills/
```

Optional URL for `verify`. Verifies a deployed HTTPS site (GET, HEAD, content types, redirects, pages, catalog, raw files, marketplace manifests, archives, and digests) instead of local `dist/`.

Concept: [Skill pack and discovery index](learn.md#skill-pack-and-discovery-index).

### `--help`

```sh
bun lib/index.ts --help
```

Prints CLI usage and exits with `0`. Short flag: `-h`.

Concept: [Build and resolve](learn.md#build-and-resolve).

## Package scripts

Defined in `package.json`.

### `skills:resolve`

```sh
bun run skills:resolve
```

Runs `bun lib/index.ts resolve`.

Concept: [Build and resolve](learn.md#build-and-resolve).

### `skills:update`

```sh
bun run skills:update
```

Runs `bun lib/index.ts update`.

Concept: [Build and resolve](learn.md#build-and-resolve).

### `skills:verify`

```sh
bun run skills:verify
```

Runs `bun lib/index.ts verify`.

Concept: [Skill pack and discovery index](learn.md#skill-pack-and-discovery-index).

### `typecheck`

```sh
bun run typecheck
```

Runs `tsc --noEmit` across `lib/` and `tests/`.

Concept: [Build and resolve](learn.md#build-and-resolve).

### `test`

```sh
bun test
```

Runs the test suite in `tests/`.

Concept: [Build and resolve](learn.md#build-and-resolve).

### `evals`

```sh
bun run evals
```

Runs `bun lib/evals/cli.ts` to evaluate skill trigger and behavior cases in `evals/`.

Concept: [Skill](learn.md#skill).

### `docs:check`

```sh
bun run docs:check
```

Runs `bun lib/docs-check.ts` to verify documentation examples, reference coverage, cross-links, internal links, and the URL list/redirects.

Concept: [Build and resolve](learn.md#build-and-resolve).

## Configuration schema

Defined in `schemas/skills.config.schema.json`.

### `external`

```json
{
  "$schema": "./schemas/skills.config.schema.json",
  "external": []
}
```

Required top-level array of external skill dependency objects (`githubSource`, `repoSource`, or `siteSource`).

Concept: [External skill](learn.md#external-skill).

### `githubSource`

```json
{
  "$schema": "./schemas/skills.config.schema.json",
  "external": [
    {
      "source": "owner/repo",
      "skill": "example-skill",
      "ref": "main",
      "path": "skills/example-skill",
      "as": "renamed-skill"
    }
  ]
}
```

Imports one named skill from a GitHub repository. Required fields: `source` (`owner/repo`) and `skill`. Optional fields: `ref`, `path`, and `as` (published name override).

Concept: [External skill](learn.md#external-skill).

### `repoSource`

```json
{
  "$schema": "./schemas/skills.config.schema.json",
  "external": [
    {
      "source": "owner/repo",
      "ref": "main",
      "exclude": ["unwanted-skill"]
    }
  ]
}
```

Imports every skill in a GitHub repository. Required field: `source` (`owner/repo`). Optional fields: `ref` and `exclude` (array of skill names to omit).

Concept: [External skill](learn.md#external-skill).

### `pluginSource`

```json
{
  "$schema": "./schemas/skills.config.schema.json",
  "external": [
    {
      "source": "cursor/plugins",
      "plugin": "pstack",
      "ref": "main",
      "exclude": ["unwanted-skill"],
      "renames": {
        "swarm": "pstack-swarm",
        "tdd": "pstack-tdd",
        "teach": "pstack-teach"
      }
    }
  ]
}
```

Imports an Agent Plugins plugin from a GitHub repository. Required fields: `source` (`owner/repo`) and `plugin` (path to the plugin directory inside the repository, or `.` for a root plugin). Optional fields: `ref`, `exclude`, and `renames` (upstream skill name to published name map). Publishes every skill below `<plugin>/skills/` at one locked commit.

Concept: [Plugin source](learn.md#plugin-source).

### `siteSource`

```json
{
  "$schema": "./schemas/skills.config.schema.json",
  "external": [
    {
      "site": "https://example.com/skills",
      "skill": "example-skill",
      "as": "renamed-skill"
    }
  ]
}
```

Imports one skill from an HTTPS Agent Skills Discovery v0.2.0 site. Required fields: `site` (`https://...`) and `skill`. Optional field: `as`.

Concept: [External skill](learn.md#external-skill).

## Lockfile schema

Defined in `schemas/skills.lock.schema.json`. Keys follow `<owner/repo|site>#<skill>`.

### `githubResolution`

```json
{
  "$schema": "./schemas/skills.lock.schema.json",
  "owner/repo#example-skill": {
    "commit": "0123456789abcdef0123456789abcdef01234567"
  }
}
```

Pins a GitHub-sourced skill to a 40-character lowercase hexadecimal `commit` SHA.

Concept: [Lockfile and vendor store](learn.md#lockfile-and-vendor-store).

### `siteResolution`

```json
{
  "$schema": "./schemas/skills.lock.schema.json",
  "https://example.com/skills#example-skill": {
    "digest": "sha256:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef"
  }
}
```

Pins a site-sourced skill to a `sha256:` `digest` matching an artifact stored in `vendor/sha256/`.

Concept: [Lockfile and vendor store](learn.md#lockfile-and-vendor-store).
