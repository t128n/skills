# Skill Pack Notes

## Naming

- Names are lowercase, hyphenated, English, without abbreviations, and at most three words. The directory name equals `name:` in `SKILL.md`.
- Three kinds of skill, each with its own pattern:
  - **Action** (a workflow the agent runs): `<verb>-<object>`, with the verbs `write-`, `review-` and `setup-`. Example: `write-documentation`, `write-rfc`.
  - **Reference** (knowledge the agent applies): `<topic>-principles` or `<topic>-guidelines`. Example: `engineering-principles`, `german-writing-guidelines`.
  - **Integration** (a tool or service): the tool's name. Example: `github`. A skill that overrides an upstream skill keeps the upstream name (`agent-browser`).
- A slash command that wraps a skill has the same name as the skill.

## Frontmatter

- `name:` unquoted. `description:` in double quotes.
- The description starts with an imperative verb, says what the skill does, then "Use when …". It stays under 1024 characters.

## Layout

- Own skills live in `skills/<name>/`. External skills are declared in `skills.config.json`; a `{ "source": "owner/repo" }` entry without `skill` takes every skill of that repository, and `exclude` removes names from it.
- Run `bun run skills:resolve` after changing `skills.config.json`, then `bun run skills:verify` and `bun test`.

## Site UI

- The pages are React components in `src/components/site/`, rendered to static HTML by Astro. Pages must not contain `<script>`, so never add a `client:*` directive.
- Components are stock shadcn/ui (`base-nova`, Base UI) in `src/components/ui/`. Add one with `bunx shadcn@latest add <name>`. Do not edit those files; wrap them in `src/components/site/`.
- The theme is the t128n design registry (github.com/t128n/design) in `src/styles/globals.css`. Dark mode is the `prefers-color-scheme` media query, not a `.dark` class.
- To pull theme changes, run `bunx shadcn@latest add t128n/design/t128n`; `"registries"` in `components.json` stays `{}`. Move any new dark values from the added `.dark` block into the media query and delete the block.
