# Amp

Documentation paths checked 2026-12-13. Some paths and surfaces below were not established by the cited documentation; mark them uncertain rather than assuming they are loaded.

| Surface | Global | Project / workspace |
| --- | --- | --- |
| Instructions | `~/.config/amp/AGENTS.md`, `~/.config/AGENTS.md`; system `/etc/ampcode/AGENTS.md` | `AGENTS.md` in the current directory, parents and subtrees |
| Skills and commands | `~/.config/agents/skills/`, `~/.agents/skills/`, `~/.config/amp/skills/`; Claude skill locations may be compatible | `.agents/skills/`; Claude skill locations may be compatible |
| Agents | Not established by the cited docs | Not established by the cited docs |
| MCP | `amp.mcpServers` in settings | `amp.mcpServers` in settings |
| Hooks and plugins | Plugins in `~/.config/amp/plugins/`; hook paths not established | Plugins in `.amp/plugins/`; hook paths not established |
| Permissions and settings | `~/.config/amp/settings.json` or `.jsonc` | `.amp/settings.json` or `.jsonc` |

No native setup-checkup diagnostics for agents, hooks, permissions or loaded inventory were established by the cited docs. Mark these checks not checkable unless another current official source or session diagnostic establishes them. Do not infer that a plugin is a hook or that a compatible Claude file is active.

Official docs: [AGENTS.md](https://ampcode.com/docs/customize/agents-md), [skills](https://ampcode.com/docs/customize/skills), [MCP](https://ampcode.com/docs/customize/mcp), [plugins](https://ampcode.com/docs/customize/plugins), [settings](https://ampcode.com/docs/cli/settings).

Avoid printing raw settings or MCP values; redact secrets and personal information.
