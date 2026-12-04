# Learn

This guide teaches the concepts behind `@t128n/skills` in reading order. Each section starts with the problem, introduces one concept, and links to what it unlocks.

## Why a curated skill pack

Teams copy agent instructions from wikis, gists, and upstream repositories by hand. Copies drift, upstream edits break workflows silently, and every tool expects a different directory layout.

`@t128n/skills` solves this by assembling a single, pinned [skill pack](#skill-pack-and-discovery-index) and publishing it as a static [discovery index](#skill-pack-and-discovery-index). Consumers install the pack with one command, and maintainers review every upstream change as a lockfile diff.

## Skill

Without a standard format, an agent cannot tell which instructions apply to a task or where supporting scripts live.

A **skill** is a directory containing a `SKILL.md` file with YAML frontmatter (`name` and `description`) and optional supporting files. The agent reads `name` and `description` to decide when to load the full `SKILL.md`.

```text
my-skill/
├── SKILL.md
└── helper.md
```

<details>
<summary>Aside: Frontmatter constraints in this repository</summary>

- `name` is unquoted, lowercase, hyphenated, and matches the directory name.
- `description` is double-quoted, starts with an imperative verb, includes `"Use when …"`, and stays under 1024 characters.

</details>

This unlocks authoring [own skills](#own-skill) and importing [external skills](#external-skill).

## Own skill

Storing team-specific workflows in personal dotfiles makes them hard to review and share.

An **own skill** is a [skill](#skill) authored directly in this repository under `skills/<name>/`. Local discovery scans `skills/` and publishes each directory as an [artifact](#skill-pack-and-discovery-index).

```sh
ls skills/
```

Next: importing [external skills](#external-skill).

## External skill

Copying third-party skills into `skills/` mixes local edits with upstream code and hides where a skill came from.

An **external skill** is a [skill](#skill) declared in `skills.config.json` under [`external`](reference.md#external). You can import a single skill from GitHub with [`githubSource`](reference.md#githubsource), an entire repository with [`repoSource`](reference.md#reposource), or a skill from another discovery site with [`siteSource`](reference.md#sitesource).

```json
{
  "$schema": "./schemas/skills.config.schema.json",
  "external": [
    {
      "source": "vercel-labs/skills",
      "skill": "find-skills"
    }
  ]
}
```

External skills require pinning so builds stay reproducible. That is the job of the [lockfile and vendor store](#lockfile-and-vendor-store).

## Lockfile and vendor store

Fetching `main` from GitHub or a remote URL during every build makes builds non-deterministic and vulnerable to upstream breaks or offline failures.

The **lockfile** (`skills.lock.json`) pins every [external skill](#external-skill) to an immutable version:

- GitHub dependencies pin a 40-character commit SHA via [`githubResolution`](reference.md#githubresolution).
- Website dependencies pin a SHA-256 digest via [`siteResolution`](reference.md#siteresolution), and the **vendor store** (`vendor/sha256/`) caches the approved [artifact](#skill-pack-and-discovery-index) bytes in Git.

```json
{
  "$schema": "./schemas/skills.lock.schema.json",
  "vercel-labs/skills#find-skills": {
    "commit": "0123456789abcdef0123456789abcdef01234567"
  }
}
```

With inputs pinned, the pack can be assembled into a [skill pack and discovery index](#skill-pack-and-discovery-index).

## Skill pack and discovery index

Publishing raw Markdown files on GitHub forces clients to guess URLs and trust unverified downloads.

A **skill pack** is the combined set of [own skills](#own-skill) and [external skills](#external-skill) built into `dist/`. Alongside `index.html`, the build writes a **discovery index** at `.well-known/agent-skills/index.json` conforming to Agent Skills Discovery v0.2.0. Each entry points to an **artifact** (`SKILL.md` for single-file skills, or `<name>.tar.gz` for multi-file skills) and includes its SHA-256 digest.

<details>
<summary>Aside: Deterministic archives</summary>

Multi-file skills are packed as deterministic ustar `.tar.gz` archives with normalized gzip headers and sorted paths. Re-running the build produces byte-identical output.

</details>

This separation of pinned inputs and static output is managed by [build and resolve](#build-and-resolve).

## Build and resolve

Running a single command that both fetches new upstream versions and builds the site hides upstream changes inside deployment runs.

`@t128n/skills` separates dependency resolution from site generation:

- [`resolve`](reference.md#resolve) (via [`skills:resolve`](reference.md#skillsresolve)) adds missing entries to `skills.lock.json` and drops removed ones, while keeping existing pins unchanged.
- [`update`](reference.md#update) (via [`skills:update`](reference.md#skillsupdate)) re-resolves every external dependency to its latest version.
- [`build`](reference.md#build) reads only `skills/`, `skills.config.json`, `skills.lock.json`, and `vendor/sha256/` to write `dist/`. It never modifies the lockfile.
- [`verify`](reference.md#verify) (via [`skills:verify`](reference.md#skillsverify)) checks `dist/` (or a deployed URL with [`--base-url`](reference.md#--base-url)) for valid structure, digests, and index metadata.
