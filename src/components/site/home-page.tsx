import type { SiteModel } from "#lib/astro.ts";
import { Badge } from "@/components/ui/badge";
import { cn } from "cn";
import { buttonVariants } from "@/components/ui/button";
import { Command, PageHeader, SiteShell } from "./site-shell";
import { SkillTable } from "./skill-table";

export function HomePage({ site }: { site: SiteModel }) {
  const base = site.basePath;
  return (
    <SiteShell site={site} current="home">
      <PageHeader title="Skills">
        <p>
          <code className="text-foreground">@t128n/skills</code> is a curated skill pack for coding agents, with
          Agent Skills Discovery index, hosted marketplace and web plugins.
        </p>
      </PageHeader>
      <section aria-labelledby="install" className="mb-10 flex max-w-2xl flex-col gap-3">
        <h2 id="install" className="text-sm font-medium">
          Install
        </h2>
        <Command>{`npx skills add ${site.publicUrl} -g`}</Command>
        <div className="flex flex-wrap gap-2">
          <a href={`${base}quickstart/`} className={cn(buttonVariants({ size: "sm" }))}>
            Quickstart
          </a>
          <a href={site.catalogUrl} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
            catalog.json
          </a>
          <a href={site.marketplaceUrl} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
            marketplace.json
          </a>
          <a href={site.indexUrl} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
            Discovery index
          </a>
        </div>
      </section>
      <section aria-labelledby="all-skills" className="flex flex-col gap-3">
        <h2 id="all-skills" className="flex items-center gap-2 text-sm font-medium">
          All skills <Badge variant="secondary">{site.skills.length}</Badge>
        </h2>
        <SkillTable site={site} />
      </section>
    </SiteShell>
  );
}
