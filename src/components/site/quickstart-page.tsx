import type { ReactNode } from "react";
import type { SiteModel } from "#lib/astro.ts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Command, PageHeader, SiteShell, TextLink } from "./site-shell";

function Step({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 text-muted-foreground [&_code]:text-foreground">{children}</CardContent>
    </Card>
  );
}

export function QuickstartPage({ site }: { site: SiteModel }) {
  const base = site.basePath;
  const catalog = <TextLink href={`${base}catalog/`}>catalog</TextLink>;
  return (
    <SiteShell site={site} current="quickstart">
      <PageHeader title="Quickstart">
        <p>
          Install the skills into your agent. Every path uses the same{" "}
          <TextLink href={site.catalogUrl}>catalog.json</TextLink> and{" "}
          <TextLink href={site.indexUrl}>discovery index</TextLink>.
        </p>
      </PageHeader>
      <div className="flex max-w-3xl flex-col gap-4">
        <Step title="Terminal coding agents">
          <p>Install selected skills globally with the skills CLI:</p>
          <Command>{`npx skills add ${site.publicUrl} -g`}</Command>
          <p>Choose the subset you want when prompted. Re-run the command to review available skills again.</p>
        </Step>
        <Step title="Microsoft 365 Copilot">
          <p>
            Create personal skills in Copilot from the {catalog}: open a skill's canonical page, copy its{" "}
            <code>SKILL.md</code> and listed supporting text files from <code>{`${base}skill/<name>/`}</code>, and
            preserve their relative paths.
          </p>
          <p>Scripts and binaries stay in the downloadable artifact linked from the catalog entry.</p>
        </Step>
        <Step title="Claude Code and plugin packages">
          <p>
            Claude Code can add the hosted <TextLink href={site.marketplaceUrl}>marketplace.json</TextLink> and
            install <code>t128n-skills</code> from its content-addressed archive. Direct downloads:{" "}
            <TextLink href={`${base}t128n-skills-claude.zip`}>t128n-skills-claude.zip</TextLink> and{" "}
            <TextLink href={`${base}t128n-skills-chatgpt.zip`}>t128n-skills-chatgpt.zip</TextLink>.
          </p>
        </Step>
        <Step title="Global engineering instructions">
          <p>
            Optionally merge the short, always-loaded{" "}
            <TextLink href={`${base}global.md`}>global engineering instructions</TextLink> into your agent's native
            user instructions. It is not a skill and is not part of the skill pack.
          </p>
          <Command>bunx github:t128n/skills --agent codex</Command>
          <p>
            Use <code>--agent claude</code> or <code>--agent opencode</code> for other agents. Existing content is
            preserved in a marked block; re-run the command to update it, or add <code>--remove</code> to delete the
            block.
          </p>
        </Step>
        <Step title="Manual upload fallback">
          <p>
            For chat clients without a terminal or personal-skill API, open a skill's canonical page in the {catalog},
            copy its <code>SKILL.md</code> from <code>{`${base}skill/<name>/SKILL.md`}</code>, add the listed
            supporting text files next to it, then upload or paste the skill as your client allows. Scripts stay in
            the downloadable artifact.
          </p>
        </Step>
      </div>
    </SiteShell>
  );
}
