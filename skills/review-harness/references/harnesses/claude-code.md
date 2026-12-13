# Claude Code

Documentation paths checked 2026-12-13. Verify current behavior against the linked official documentation, especially for version-dependent commands.

| Surface | Global | Project / workspace |
| --- | --- | --- |
| Instructions and rules | `~/.claude/CLAUDE.md`, `~/.claude/rules/`; managed Linux instructions may be at `/etc/claude-code/CLAUDE.md` | `CLAUDE.md` or `.claude/CLAUDE.md`, `CLAUDE.local.md`, nested `CLAUDE.md`, `.claude/rules/`; `AGENTS.md` may also be read in supported configurations |
| Skills and commands | `~/.claude/skills/` | `.claude/skills/`; legacy `.claude/commands/` |
| Agents | `~/.claude/agents/` | `.claude/agents/` |
| MCP | `~/.claude.json` (user and local project configuration) | `.mcp.json` |
| Hooks | Configured in settings files | Configured in settings files |
| Permissions and settings | `~/.claude/settings.json`, managed settings | `.claude/settings.json`, `.claude/settings.local.json` |

Use `/context`, `/memory`, `/skills`, `/hooks`, `/mcp`, `/permissions` and `/status` to inspect loaded context and configuration where available. `/doctor` includes installation and usage checks outside this review's scope; do not report those. `/doctor prompt-audit` is version-dependent; use the repository's `review-prompts` skill for the prompt audit. `claude doctor` is an installation diagnostic and is out of scope.

Official docs: [memory](https://code.claude.com/docs/en/memory), [skills](https://code.claude.com/docs/en/skills), [subagents](https://code.claude.com/docs/en/sub-agents), [MCP](https://code.claude.com/docs/en/mcp), [hooks](https://code.claude.com/docs/en/hooks), [settings](https://code.claude.com/docs/en/settings), [permissions](https://code.claude.com/docs/en/permissions), [commands](https://code.claude.com/docs/en/commands), [debug your configuration](https://code.claude.com/docs/en/debug-your-config).

Do not treat a file's presence as proof it loaded. Do not expose values from settings or `~/.claude.json`; inventory names and relevant structure only.
