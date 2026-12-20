import type { ReactNode } from "react";
import type { SiteModel } from "#lib/astro.ts";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "cn";

type Page = "home" | "catalog" | "quickstart" | "skill";

export function SiteShell({ site, current, children }: { site: SiteModel; current: Page; children: ReactNode }) {
  const base = site.basePath;
  const nav = [
    { page: "home", label: "Skills", href: base },
    { page: "catalog", label: "Catalog", href: `${base}catalog/` },
    { page: "quickstart", label: "Quickstart", href: `${base}quickstart/` },
  ] as const;
  return (
    <div className="flex min-h-svh flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:ring-3 focus:ring-ring/50"
      >
        Skip to content
      </a>
      <header className="border-b">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center gap-4 px-4">
          <a href="https://t128n.dev" className="text-sm font-semibold tracking-tight">
            t128n.dev
          </a>
          <nav aria-label="Site" className="flex items-center gap-1">
            {nav.map((item) => (
              <a
                key={item.page}
                href={item.href}
                aria-current={current === item.page ? "page" : undefined}
                className={cn(
                  buttonVariants({ variant: "ghost", size: "sm" }),
                  "text-muted-foreground aria-[current=page]:bg-muted aria-[current=page]:text-foreground",
                )}
              >
                {item.label}
              </a>
            ))}
          </nav>
          <a
            href="https://github.com/t128n/skills"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }), "ml-auto hidden sm:inline-flex")}
          >
            GitHub
          </a>
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 outline-none">
        {children}
      </main>
      <footer className="border-t">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-6 text-xs text-muted-foreground">
          <span>© {new Date().getFullYear()} Torben Haack</span>
          <span>Plugin {site.pluginVersion}</span>
          <a href={site.indexUrl} className="hover:text-foreground">
            Discovery index
          </a>
          <a href={`${base}sitemap.xml`} className="hover:text-foreground">
            Sitemap
          </a>
          <a href="https://github.com/t128n/skills" className="hover:text-foreground">
            Source
          </a>
          <a href="https://github.com/t128n/skills/issues" className="hover:text-foreground">
            Issues
          </a>
        </div>
      </footer>
    </div>
  );
}

export function PageHeader({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-2">
      <h1 className="font-heading text-3xl font-semibold tracking-tight">{title}</h1>
      {children && <div className="max-w-2xl break-words text-muted-foreground">{children}</div>}
    </div>
  );
}

export function Command({ children }: { children: string }) {
  return (
    <pre className="overflow-x-auto rounded-lg border bg-muted/50 px-4 py-3 text-sm">
      <code>{children}</code>
    </pre>
  );
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className="font-medium text-foreground underline underline-offset-4">
      {children}
    </a>
  );
}
