# Grok Build (formerly Cursor)

Paths checked 2026-12-13 against the official docs linked per row. Cursor documentation redirects to Grok Build documentation ([rename announcement](https://grok.com/news/cursor-is-now-grok-build)). Two different surfaces exist — identify which one is running first, then use only that section's table: the paths are not interchangeable.

## Agents Window

| Surface | Global | Project / workspace |
| --- | --- | --- |
| [Instructions and rules](https://docs.grok.com/build/agents-window/rules) | User Rules in settings | `AGENTS.md` at root and below; `.cursor/rules/*.mdc`; Team Rules |
| [Skills](https://docs.grok.com/build/agents-window/skills) | `~/.agents/skills/`, `~/.cursor/skills/` | `.agents/skills/`, `.cursor/skills/`; compatible `.claude/skills/`, `.codex/skills/` |
| [Agents](https://docs.grok.com/build/agents-window/subagents) | `~/.cursor/agents/` | `.cursor/agents/`; compatible `.claude/agents/`, `.grok/agents/` |
| [MCP](https://docs.grok.com/build/agents-window/mcp) | `~/.cursor/mcp.json` | `.cursor/mcp.json` |
| [Hooks](https://docs.grok.com/build/agents-window/hooks) | `~/.cursor/hooks.json` | `.cursor/hooks.json` |
| [Permissions and settings](https://docs.grok.com/build/agents-window/reference/permissions) | `~/.cursor/permissions.json`; user settings | `<workspace>/.cursor/permissions.json`; Team Rules |

**Verify loaded:** no Agents Window setup-checkup diagnostic was found in the cited docs — mark the affected checks not checkable rather than guessing loaded state.

## Terminal UI

| Surface | Global | Project / workspace |
| --- | --- | --- |
| [Instructions and rules](https://docs.grok.com/build/features/project-rules) | `~/.grok/`; compatible `AGENTS.md`, `CLAUDE.md`, `CLAUDE.local.md` | `AGENTS.md`; `.grok/rules/*.md`; plain Markdown in `.claude/rules/` and `.cursor/rules/` |
| [Skills](https://docs.grok.com/build/features/skills-plugins-marketplaces) | `~/.grok/skills/`, `~/.agents/skills/` | `.grok/skills/` |
| [Agents](https://docs.grok.com/build/features/subagents) | `~/.grok/agents/` | `.grok/agents/` |
| [MCP](https://docs.grok.com/build/features/mcp-servers) | `~/.claude.json` | `.grok/config.toml`; compatible `.cursor/mcp.json`, `.mcp.json` |
| [Hooks](https://docs.grok.com/build/features/hooks) | `~/.grok/hooks/*.json`; compatible `.claude/settings.json`, `.cursor/hooks.json` | `.grok/hooks/` |
| [Permissions and settings](https://docs.grok.com/build/features/permissions) | `~/.grok/config.toml` | `.grok/config.toml`, `.grok/sandbox.toml` |

**Verify loaded:** `/context`, `/hooks`, `/skills`, `/mcps`, and `grok mcp doctor` (MCP only — treat it as limited to its documented scope); see [modes and commands](https://docs.grok.com/build/modes-and-commands) and the [CLI reference](https://docs.grok.com/build/cli/reference).

Compatibility folders are loaded by some surfaces; do not count them as evidence that the corresponding source harness is running, and do not count the same loaded file twice.
