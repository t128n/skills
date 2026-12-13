# OpenCode

Documentation paths checked 2026-12-13. OpenCode can load compatible instruction, skill and agent files from other harnesses; verify loading before counting or comparing them.

| Surface | Global | Project / workspace |
| --- | --- | --- |
| Instructions | `~/.config/opencode/AGENTS.md`; `~/.claude/CLAUDE.md` fallback | `AGENTS.md` from workspace parents; `CLAUDE.md` fallback |
| Skills and commands | `~/.config/opencode/skills/`; compatible `~/.claude/skills/`, `~/.agents/skills/` | `.opencode/skills/`; compatible `.claude/skills/`, `.agents/skills/` |
| Agents | `~/.config/opencode/agents/` | `.opencode/agents/` |
| MCP | `~/.config/opencode/opencode.json` or `.jsonc` | `opencode.json` or `.jsonc`; `.opencode/` configuration |
| Hooks and plugins | Plugins in `~/.config/opencode/plugins/` | Plugins in `.opencode/plugins/` |
| Permissions and settings | `~/.config/opencode/opencode.json` or `.jsonc`; `/etc/opencode/` | `opencode.json` or `.jsonc`; `.opencode/` configuration |

Read-only diagnostics include `opencode debug config`, `opencode debug paths`, `opencode debug agents`, and `opencode mcp list`. Review output for secrets before quoting it; cite the diagnostic and summarize only relevant redacted evidence.

Official docs: [instructions](https://opencode.ai/docs/instructions/), [skills](https://opencode.ai/docs/skills/), [agents](https://opencode.ai/docs/agents/), [MCP servers](https://opencode.ai/docs/mcp-servers/), [plugins](https://opencode.ai/docs/plugins/), [permissions](https://opencode.ai/docs/permissions/), [config](https://opencode.ai/docs/config/), [CLI commands](https://opencode.ai/docs/cli/commands/).

Do not treat compatible Claude or `.agents` files as proof that Claude Code or another harness is running. Avoid printing configuration values.
