# Quick start: Maintain the pack

Set up the repository locally, resolve pinned dependencies, build `dist/`, and verify the generated [skill pack](learn.md#skill-pack-and-discovery-index).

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

4. Verify the generated [discovery index](learn.md#skill-pack-and-discovery-index) and [artifacts](learn.md#skill-pack-and-discovery-index) using [`skills:verify`](reference.md#skillsverify):

   ```sh
   bun run skills:verify
   ```

## Result

`dist/.well-known/agent-skills/index.json` and all skill artifacts are built and verified locally.
