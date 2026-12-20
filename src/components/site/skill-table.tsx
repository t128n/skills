import type { SiteModel } from "#lib/astro.ts";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export function SkillTable({ site, showFiles = false }: { site: SiteModel; showFiles?: boolean }) {
  const base = site.basePath;
  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead scope="col" className="px-4">
              Skill
            </TableHead>
            <TableHead scope="col" className="px-4">
              Description
            </TableHead>
            {showFiles && (
              <TableHead scope="col" className="px-4">
                Files
              </TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {site.skills.map((skill) => (
            <TableRow key={skill.name}>
              <TableHead scope="row" className="px-4 py-3 align-top font-normal">
                <a href={`${base}skill/${skill.name}/`} className="hover:underline">
                  <code className="text-[0.8125rem] font-medium">{skill.name}</code>
                </a>
              </TableHead>
              <TableCell className="px-4 py-3 align-top whitespace-normal wrap-anywhere text-muted-foreground">
                {skill.description}
              </TableCell>
              {showFiles && (
                <TableCell className="px-4 py-3 align-top text-muted-foreground">
                  <a href={`${base}skill/${skill.name}/SKILL.md`} className="hover:text-foreground hover:underline">
                    SKILL.md
                  </a>
                  {" · "}
                  <a
                    href={`${base}.well-known/agent-skills/${skill.artifactPath}`}
                    className="hover:text-foreground hover:underline"
                  >
                    artifact
                  </a>
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
