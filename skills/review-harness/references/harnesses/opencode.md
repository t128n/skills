# OpenCode

Paths checked 2026-12-13 against the official docs linked per row. OpenCode can load compatible instruction, skill and agent files from other harnesses; verify loading before counting or comparing them, and never treat compatible Claude or `.agents` files as proof that another harness is running.

| Surface | Global | Project / workspace |
| --- | --- | --- |
| [Instructions](https://opencode.ai/docs/instructions/) | `~/.config/opencode/AGENTS.md`; `~/.claude/CLAUDE.md` fallback | `AGENTS.md` from workspace parents; `CLAUDE.md` fallback |
| [Skills and commands](https://opencode.ai/docs/skills/) ([commands](https://opencode.ai/docs/cli/commands/)) | `~/.config/opencode/skills/`; compatible `~/.claude/skills/`, `~/.agents/skills/` | `.opencode/skills/`; compatible `.claude/skills/`, `.agents/skills/` |
| [Agents](https://opencode.ai/docs/agents/) | `~/.config/opencode/agents/` | `.opencode/agents/` |
| [MCP](https://opencode.ai/docs/mcp-servers/) | `~/.config/opencode/opencode.json` or `.jsonc` | `opencode.json` or `.jsonc`; `.opencode/` configuration |
| [Hooks and plugins](https://opencode.ai/docs/plugins/) | Plugins in `~/.config/opencode/plugins/` | Plugins in `.opencode/plugins/` |
| [Permissions and settings](https://opencode.ai/docs/permissions/) ([config](https://opencode.ai/docs/config/)) | `~/.config/opencode/opencode.json` or `.jsonc`; `/etc/opencode/` | `opencode.json` or `.jsonc`; `.opencode/` configuration |

**Verify loaded:** `opencode debug config`, `opencode debug paths`, `opencode debug agents`, and `opencode mcp list` are read-only; cite the diagnostic and summarize redacted evidence — output can contain secrets.
