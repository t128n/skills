import { rmSync } from "node:fs";
import { type BuildOverrides, type LoadedSite, runAstroBuild } from "#lib/astro.ts";
import type { Paths } from "#lib/constants.ts";
import type { Context } from "#lib/context.ts";
import { publishDir, recoverDist, stagingDirFor, withDistLock } from "#lib/filesystem.ts";
import { fail } from "#lib/utils.ts";
import { verifyDist } from "#lib/verify.ts";

export { assemble } from "#lib/assemble.ts";
export type { VendorReader } from "#lib/assemble.ts";

/** Run one staged Astro build and verify it against the published contract. */
export async function stageAndVerify(
  root: string,
  paths: Paths,
  ctx: Context,
  overrides?: BuildOverrides,
): Promise<LoadedSite> {
  const loaded = await runAstroBuild(root, paths, ctx, overrides);
  const problems = await verifyDist(root);
  if (problems.length > 0) fail(`generated site is invalid:\n${problems.map((p) => `  ${p}`).join("\n")}`);
  return loaded;
}

/**
 * Normal build: locked inputs only. The lockfile is never written, and the
 * previous `dist/` stays in place until the new one is complete and verified.
 */
export async function build(paths: Paths, ctx: Context): Promise<void> {
  await withDistLock(paths.dist, async () => {
    recoverDist(paths.dist);
    const staging = stagingDirFor(paths.dist);
    rmSync(staging, { recursive: true, force: true });
    try {
      const loaded = await stageAndVerify(staging, paths, ctx);
      publishDir(staging, paths.dist);
      console.log(`\nBuilt ${loaded.registry.all().length} skills into ${paths.dist}`);
    } finally {
      rmSync(staging, { recursive: true, force: true });
    }
  });
}
