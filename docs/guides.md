# Guides

Task-focused instructions for maintaining `@t128n/skills`.

## Add an external skill

Import a third-party [skill](learn.md#skill) into the [skill pack](learn.md#skill-pack-and-discovery-index) and pin it in `skills.lock.json`.

**Assumes:** [External skill](learn.md#external-skill), [Lockfile and vendor store](learn.md#lockfile-and-vendor-store), and [Build and resolve](learn.md#build-and-resolve).

1. Add an entry to [`external`](reference.md#external) in `skills.config.json` using [`githubSource`](reference.md#githubsource), [`repoSource`](reference.md#reposource), [`pluginSource`](reference.md#pluginsource), or [`siteSource`](reference.md#sitesource):

   ```json
   {
     "$schema": "./schemas/skills.config.schema.json",
     "external": [
       {
         "source": "owner/repo",
         "skill": "example-skill"
       }
     ]
   }
   ```

2. Resolve the new dependency with [`skills:resolve`](reference.md#skillsresolve):

   ```sh
   bun run skills:resolve
   ```

3. Build and verify `dist/` with [`build`](reference.md#build), [`skills:verify`](reference.md#skillsverify), and [`test`](reference.md#test):

   ```sh
   bun run build
   bun run skills:verify
   bun test
   ```

## Author an own skill

Create a new [own skill](learn.md#own-skill) in `skills/` and verify that local discovery publishes it.

**Assumes:** [Skill](learn.md#skill) and [Own skill](learn.md#own-skill).

1. Create `skills/<name>/SKILL.md` where `<name>` is lowercase, hyphenated, and at most three words.

2. Add YAML frontmatter matching the directory name:

   ```text
   ---
   name: my-skill
   description: "Do X. Use when the user asks to X."
   ---
   ```

3. Build and verify the [skill pack](learn.md#skill-pack-and-discovery-index) with [`build`](reference.md#build) and [`skills:verify`](reference.md#skillsverify):

   ```sh
   bun run build
   bun run skills:verify
   ```

## Install or refresh published skills

Use the published [skill pack](learn.md#skill-pack-and-discovery-index) from a terminal agent, Microsoft 365 Copilot or a chat client.

**Assumes:** [Skill](learn.md#skill), [Skill pack and discovery index](learn.md#skill-pack-and-discovery-index), and [Published site](learn.md#published-site).

1. In a terminal agent, install selected skills with `npx skills add https://t128n.github.io/skills/ -g` and choose the subset.

2. In Microsoft 365 Copilot, create a personal skill from the published `skills/setup-t128n-skills/SKILL.md` file, then invoke `/setup-t128n-skills`. It lists the catalog and creates only the selected skills from the raw `SKILL.md` and supporting text files. Use `/update-t128n-skills` to refresh visible installed t128n skills after confirmation.

3. For a chat client without personal-skill creation or a terminal, copy the files from `/skill/<name>/` in the [catalog](https://t128n.github.io/skills/catalog/) and upload them manually, preserving relative paths.

4. Verify the hosted output locally with [`verify`](reference.md#verify) or against the deployment with [`--base-url`](reference.md#--base-url).

## Update locked skills

Refresh all pinned [external skills](learn.md#external-skill) to their latest upstream commits and digests.

**Assumes:** [Lockfile and vendor store](learn.md#lockfile-and-vendor-store) and [Build and resolve](learn.md#build-and-resolve).

1. Re-resolve all dependencies with [`skills:update`](reference.md#skillsupdate):

   ```sh
   bun run skills:update
   ```

2. Inspect the diff in `skills.lock.json` and `vendor/sha256/`.

3. Run [`typecheck`](reference.md#typecheck), [`test`](reference.md#test), [`build`](reference.md#build), and [`skills:verify`](reference.md#skillsverify):

   ```sh
   bun run typecheck
   bun test
   bun run build
   bun run skills:verify
   ```
