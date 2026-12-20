import type { SiteModel } from "#lib/astro.ts";
import { PageHeader, SiteShell, TextLink } from "./site-shell";
import { SkillTable } from "./skill-table";

export function CatalogPage({ site }: { site: SiteModel }) {
  return (
    <SiteShell site={site} current="catalog">
      <PageHeader title="Catalog">
        <p>
          All {site.skills.length} skills from local skills and configured external sources. Machine-readable:{" "}
          <TextLink href={site.catalogUrl}>catalog.json</TextLink> and the{" "}
          <TextLink href={site.indexUrl}>Agent Skills Discovery index</TextLink>.
        </p>
      </PageHeader>
      <SkillTable site={site} showFiles />
    </SiteShell>
  );
}
