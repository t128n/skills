# Grok Build (formerly Cursor)

Documentation paths checked 2026-12-13. Cursor documentation redirects to Grok Build documentation. The Agents Window and terminal UI have different configuration surfaces; identify which one is running before using this reference.

| Surface | Agents Window: global | Agents Window: project / workspace | Terminal UI: global | Terminal UI: project |
| --- | --- | --- | --- | --- |
| Instructions and rules | User Rules in settings | `AGENTS.md` at root and below; `.cursor/rules/*.mdc`; Team Rules | `~/.grok/`; compatible `AGENTS.md`, `CLAUDE.md`, `CLAUDE.local.md` | `AGENTS.md`; `.grok/rules/*.md`; plain Markdown in `.claude/rules/` and `.cursor/rules/` |
| Skills | `~/.agents/skills/`, `~/.cursor/skills/` | `.agents/skills/`, `.cursor/skills/`; compatible `.claude/skills/`, `.codex/skills/` | `~/.grok/skills/`, `~/.agents/skills/` | `.grok/skills/` |
| Agents | `~/.cursor/agents/` | `.cursor/agents/`; compatible `.claude/agents/`, `.grok/agents/` | `~/.grok/agents/` | `.grok/agents/` |
| MCP | `~/.cursor/mcp.json` | `.cursor/mcp.json` | `~/.claude.json` | `.grok/config.toml`; compatible `.cursor/mcp.json`, `.mcp.json` |
| Hooks | `~/.cursor/hooks.json` | `.cursor/hooks.json` | `~/.grok/hooks/*.json`; compatible `.claude/settings.json`, `.cursor/hooks.json` | `.grok/hooks/` |
| Permissions and settings | `~/.cursor/permissions.json`; user settings | `<workspace>/.cursor/permissions.json`; Team Rules | `~/.grok/config.toml` | `.grok/config.toml`, `.grok/sandbox.toml` |

No Agents Window setup-checkup diagnostic was found in the cited docs. Terminal UI diagnostics include `/context`, `/hooks`, `/skills`, `/mcps`, and `grok mcp doctor` (MCP only). Treat the MCP doctor as limited to its documented scope. Compatibility folders are loaded by some surfaces; do not count them as evidence that the corresponding source harness is running or count the same loaded file twice.

Official docs — Agents Window: [rules](https://docs.grok.com/build/agents-window/rules), [skills](https://docs.grok.com/build/agents-window/skills), [subagents](https://docs.grok.com/build/agents-window/subagents), [MCP](https://docs.grok.com/build/agents-window/mcp), [hooks](https://docs.grok.com/build/agents-window/hooks), [permissions](https://docs.grok.com/build/agents-window/reference/permissions). Terminal UI: [project rules](https://docs.grok.com/build/features/project-rules), [skills and plugins](https://docs.grok.com/build/features/skills-plugins-marketplaces), [subagents](https://docs.grok.com/build/features/subagents), [MCP servers](https://docs.grok.com/build/features/mcp-servers), [hooks](https://docs.grok.com/build/features/hooks), [permissions](https://docs.grok.com/build/features/permissions), [modes and commands](https://docs.grok.com/build/modes-and-commands), [CLI reference](https://docs.grok.com/build/cli/reference). [Rename announcement](https://grok.com/news/cursor-is-now-grok-build).

Do not print raw settings, MCP or hook values; they may contain credentials.
