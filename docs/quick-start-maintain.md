# Quick start: Maintain the pack

Set up the repository locally, resolve pinned dependencies, build `dist/` with the Astro pipeline, and verify the generated [skill pack](learn.md#skill-pack-and-discovery-index).

Python 3 must be available as `python3` to generate and verify the web plugin archives.

## Steps

1. Install dependencies with Bun:

   ```sh
   bun install --frozen-lockfile
   ```

2. Resolve any unpinned [external skills](learn.md#external-skill) into the [lockfile](learn.md#lockfile-and-vendor-store) using [`skills:resolve`](reference.md#skillsresolve):

   ```sh
   bun run skills:resolve
   ```

3. Build `dist/` from locked inputs using [`build`](reference.md#build):

   ```sh
   bun run build
   ```

4. Check the generated [discovery index](learn.md#skill-pack-and-discovery-index), catalog, pages, raw text files, plugin archives and marketplace manifest using [`skills:verify`](reference.md#skillsverify):

   ```sh
   bun run skills:verify
   ```

## Result

`dist/` contains the static Astro site (`/`), quickstart, catalog, canonical skill pages, raw text files, `catalog.json`, the `.well-known/agent-skills` discovery index and artifacts, the hosted `marketplace.json`, content-addressed plugin archives/manifests under `plugins/t128n-skills/`, and the stable plugin ZIP URLs.

The plugin `version` in the published `plugin.json`, `.claude-plugin/plugin.json` and `marketplace.json` is derived automatically from the locked content digest. Identical locked inputs produce byte-identical archives and manifests; do not edit version fields by hand.
