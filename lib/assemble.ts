import { depKey, expandConfig, isGithubDep, isPluginSkillDep, loadConfig, loadLock, assertLockMatchesConfig, type ExpandedConfig, type Lock } from "#lib/config.ts";
import type { Paths } from "#lib/constants.ts";
import type { Context } from "#lib/context.ts";
import { readVendored } from "#lib/filesystem.ts";
import { checkSkillReferences } from "#lib/references.ts";
import { SkillRegistry } from "#lib/registry.ts";
import { buildGithubSkill } from "#lib/sources/github.ts";
import { buildLocalSkills } from "#lib/sources/local.ts";
import { buildPluginSkill } from "#lib/sources/plugin.ts";
import { publishSiteSkill } from "#lib/sources/site.ts";
import { fail } from "#lib/utils.ts";

/** Reads the approved bytes of a website artifact. */
export type VendorReader = (digest: string) => Buffer;

/**
 * Produce every skill in memory from local files, locked commits and approved artifacts.
 * The lock must already match the config. Nothing is written here.
 */
export async function assemble(
  paths: Paths,
  config: ExpandedConfig,
  lock: Lock,
  ctx: Context,
  readVendor: VendorReader,
): Promise<SkillRegistry> {
  const registry = new SkillRegistry();

  console.log("Own skills:");
  for (const skill of await buildLocalSkills(paths.skillsDir)) registry.add(skill);

  console.log("External skills:");
  for (const dep of config.external) {
    const entry = lock[depKey(dep)];
    if (isPluginSkillDep(dep) && entry && "commit" in entry) {
      registry.add(await buildPluginSkill(dep, entry.commit, ctx));
    } else if (isGithubDep(dep) && entry && "commit" in entry) {
      registry.add(await buildGithubSkill(dep, entry.commit, ctx));
    } else if (!isGithubDep(dep) && !isPluginSkillDep(dep) && entry && "digest" in entry) {
      registry.add(await publishSiteSkill(dep, readVendor(entry.digest)));
    } else {
      fail(`${depKey(dep)}: lock entry has the wrong resolution type`);
    }
  }
  const referenceProblems = checkSkillReferences(registry.all());
  if (referenceProblems.length > 0) {
    fail(`generated skills have dangling references:\n${referenceProblems.map((p) => `  ${p}`).join("\n")}`);
  }
  return registry;
}

/** Load config and lock from disk, verify consistency and assemble the registry once. */
export async function loadAssembled(paths: Paths, ctx: Context): Promise<{ config: ExpandedConfig; lock: Lock; registry: SkillRegistry }> {
  const config = loadConfig(paths.config);
  const lock = loadLock(paths.lock);
  assertLockMatchesConfig(config, lock);
  const expanded = expandConfig(config, lock);
  const registry = await assemble(paths, expanded, lock, ctx, (digest) => readVendored(paths.vendor, digest));
  return { config: expanded, lock, registry };
}
