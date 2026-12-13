# GitHub Copilot CLI

Documentation paths checked 2026-12-13. `COPILOT_HOME` can change the Copilot home directory. This reference covers the CLI rather than Copilot in the GitHub website or IDE extensions.

| Surface | Global | Project / workspace |
| --- | --- | --- |
| Instructions | `~/.copilot/copilot-instructions.md`, `~/.copilot/instructions/` | `.github/copilot-instructions.md`, `.github/instructions/`, `AGENTS.md`, `CLAUDE.md`, `GEMINI.md` |
| Skills and commands | `$COPILOT_HOME/skills/`, `~/.agents/skills/` | `.github/skills/`, `.claude/skills/`, `.agents/skills/` |
| Agents | `~/.copilot/agents/` | `.github/agents/` |
| MCP | `~/.copilot/mcp-config.json` | `.mcp.json`, `.github/mcp.json` |
| Hooks | `~/.copilot/hooks/` | `.github/hooks/` |
| Permissions and settings | `~/.copilot/permissions-config.json`, `~/.copilot/settings.json` | `.github/copilot/settings.json`, `settings.local.json` |

Use `/env` to inspect loaded instructions, MCP servers, skills, agents, hooks and plugins; `/instructions`, `/context`, `/settings` Problems, and `/diagnose` for a session log are also available. Treat diagnostic output and logs as potentially sensitive: summarize only relevant details, redact values, and do not paste raw logs.

Official docs: [CLI custom instructions](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-custom-instructions), [repository instructions](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/add-custom-instructions/add-repository-instructions), [agent skills](https://docs.github.com/en/copilot/concepts/customizations/agent-skills), [custom agents](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/create-custom-agents-for-cli), [MCP servers](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-mcp-servers), [hooks](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/use-hooks), [CLI config directory](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-config-dir-reference), [permissions](https://docs.github.com/en/copilot/how-tos/copilot-cli/use-copilot-cli/allowing-tools), [CLI commands](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-command-reference).

Compatibility files do not establish which harness is running. Never print raw settings, MCP configuration or session logs.
