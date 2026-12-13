# Amp

Paths checked 2026-12-13 against the official docs linked per row. Some paths and surfaces below were not established by the cited documentation; mark them uncertain rather than assuming they are loaded.

| Surface | Global | Project / workspace |
| --- | --- | --- |
| [Instructions](https://ampcode.com/docs/customize/agents-md) | `~/.config/amp/AGENTS.md`, `~/.config/AGENTS.md`; system `/etc/ampcode/AGENTS.md` | `AGENTS.md` in the current directory, parents and subtrees |
| [Skills and commands](https://ampcode.com/docs/customize/skills) | `~/.config/agents/skills/`, `~/.agents/skills/`, `~/.config/amp/skills/`; Claude skill locations may be compatible | `.agents/skills/`; Claude skill locations may be compatible |
| Agents | Not established by the cited docs | Not established by the cited docs |
| [MCP](https://ampcode.com/docs/customize/mcp) | `amp.mcpServers` in settings | `amp.mcpServers` in settings |
| [Hooks and plugins](https://ampcode.com/docs/customize/plugins) | Plugins in `~/.config/amp/plugins/`; hook paths not established | Plugins in `.amp/plugins/`; hook paths not established |
| [Permissions and settings](https://ampcode.com/docs/cli/settings) | `~/.config/amp/settings.json` or `.jsonc` | `.amp/settings.json` or `.jsonc` |

**Verify loaded:** no native setup-checkup diagnostics for agents, hooks, permissions or loaded inventory were established by the cited docs — mark these checks not checkable unless another current official source or session diagnostic establishes them. Do not infer that a plugin is a hook or that a compatible Claude file is active.
