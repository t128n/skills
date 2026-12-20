import type { ReactNode } from "react";
import type { SiteModel, SiteSkill } from "#lib/astro.ts";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader, SiteShell } from "./site-shell";

function Meta({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 sm:grid-cols-[8rem_1fr] sm:gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

const link = "underline-offset-4 hover:underline";

export function SkillPage({ site, skill }: { site: SiteModel; skill: SiteSkill }) {
  const base = site.basePath;
  return (
    <SiteShell site={site} current="skill">
      <article>
        <PageHeader title={<code>{skill.name}</code>}>
          <p>{skill.description}</p>
        </PageHeader>
        <Card className="mb-10">
          <CardContent>
            <dl className="flex flex-col gap-3 text-sm">
              <Meta label="Source">
                {skill.sourceUrl ? (
                  <a href={skill.sourceUrl} className={link}>
                    {skill.source}
                  </a>
                ) : (
                  <Badge variant="secondary">{skill.source}</Badge>
                )}
              </Meta>
              <Meta label="Digest">
                <code className="text-xs">{skill.digest}</code>
              </Meta>
              <Meta label="Canonical URL">
                <a href={skill.canonicalUrl} className={link}>
                  {skill.canonicalUrl}
                </a>
              </Meta>
              <Meta label="Artifact">
                <a href={`${base}.well-known/agent-skills/${skill.artifactPath}`} className={link}>
                  {skill.artifactPath}
                </a>
              </Meta>
              <Meta label="Raw files">
                <ul className="flex flex-wrap gap-1.5">
                  {skill.files.map((file) => (
                    <li key={file.path}>
                      <Badge variant="outline" render={<a href={`${base}skill/${skill.name}/${file.path}`} />}>
                        <code>{file.path}</code>
                      </Badge>
                    </li>
                  ))}
                </ul>
              </Meta>
            </dl>
          </CardContent>
        </Card>
        <div
          className="prose prose-neutral dark:prose-invert prose-headings:font-heading prose-headings:font-semibold prose-headings:tracking-tight prose-a:underline-offset-4 prose-code:font-medium prose-code:before:content-none prose-code:after:content-none prose-pre:border prose-pre:bg-muted/50 prose-pre:text-foreground"
          dangerouslySetInnerHTML={{ __html: skill.markdownHtml }}
        />
        <details className="mt-12 rounded-lg border px-4 py-3 text-sm">
          <summary className="cursor-pointer font-medium">All skills ({site.skills.length})</summary>
          <ul className="mt-3 grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
            {site.skills.map((entry) => (
              <li key={entry.name}>
                <a
                  href={`${base}skill/${entry.name}/`}
                  aria-current={entry.name === skill.name ? "page" : undefined}
                  className="text-muted-foreground hover:text-foreground aria-[current=page]:text-foreground"
                >
                  <code>{entry.name}</code>
                </a>
              </li>
            ))}
          </ul>
        </details>
      </article>
    </SiteShell>
  );
}
