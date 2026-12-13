# Claude Code

Paths checked 2026-12-13 against the official docs linked per row. Verify current behavior there, especially for version-dependent commands.

| Surface | Global | Project / workspace |
| --- | --- | --- |
| [Instructions and rules](https://code.claude.com/docs/en/memory) | `~/.claude/CLAUDE.md`, `~/.claude/rules/`; managed Linux instructions may be at `/etc/claude-code/CLAUDE.md` | `CLAUDE.md` or `.claude/CLAUDE.md`, `CLAUDE.local.md`, nested `CLAUDE.md`, `.claude/rules/`; `AGENTS.md` may also be read in supported configurations |
| [Skills](https://code.claude.com/docs/en/skills) and [commands](https://code.claude.com/docs/en/commands) | `~/.claude/skills/` | `.claude/skills/`; legacy `.claude/commands/` |
| [Agents](https://code.claude.com/docs/en/sub-agents) | `~/.claude/agents/` | `.claude/agents/` |
| [MCP](https://code.claude.com/docs/en/mcp) | `~/.claude.json` (user and local project configuration) | `.mcp.json` |
| [Hooks](https://code.claude.com/docs/en/hooks) | Configured in settings files | Configured in settings files |
| [Permissions and settings](https://code.claude.com/docs/en/settings) ([permissions](https://code.claude.com/docs/en/permissions)) | `~/.claude/settings.json`, managed settings | `.claude/settings.json`, `.claude/settings.local.json` |

**Verify loaded:** `/context`, `/memory`, `/skills`, `/hooks`, `/mcp`, `/permissions` and `/status` inspect loaded context and configuration where available; see [debug your configuration](https://code.claude.com/docs/en/debug-your-config). `/doctor` includes installation and usage checks outside this review's scope; do not report those. `claude doctor` is an installation diagnostic and is out of scope. `/doctor prompt-audit` is version-dependent; reach `review-prompts` (§5 of the parent skill) instead.
