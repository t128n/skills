# GitHub Copilot CLI

Paths checked 2026-12-13 against the official docs linked per row. `COPILOT_HOME` can change the Copilot home directory. This reference covers the CLI rather than Copilot in the GitHub website or IDE extensions. Compatibility files in the table do not establish which harness is running.

| Surface | Global | Project / workspace |
| --- | --- | --- |
| [Instructions](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-custom-instructions) ([repository instructions](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/add-custom-instructions/add-repository-instructions)) | `~/.copilot/copilot-instructions.md`, `~/.copilot/instructions/` | `.github/copilot-instructions.md`, `.github/instructions/`, `AGENTS.md`, `CLAUDE.md`, `GEMINI.md` |
| [Skills and commands](https://docs.github.com/en/copilot/concepts/customizations/agent-skills) | `$COPILOT_HOME/skills/`, `~/.agents/skills/` | `.github/skills/`, `.claude/skills/`, `.agents/skills/` |
| [Agents](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/create-custom-agents-for-cli) | `~/.copilot/agents/` | `.github/agents/` |
| [MCP](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-mcp-servers) | `~/.copilot/mcp-config.json` | `.mcp.json`, `.github/mcp.json` |
| [Hooks](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/use-hooks) | `~/.copilot/hooks/` | `.github/hooks/` |
| [Permissions and settings](https://docs.github.com/en/copilot/how-tos/copilot-cli/use-copilot-cli/allowing-tools) ([config directory](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-config-dir-reference)) | `~/.copilot/permissions-config.json`, `~/.copilot/settings.json` | `.github/copilot/settings.json`, `settings.local.json` |

**Verify loaded:** `/env` inspects loaded instructions, MCP servers, skills, agents, hooks and plugins; `/instructions`, `/context`, `/settings` Problems, and `/diagnose` for a session log are also available — see [CLI commands](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-command-reference). Summarize only relevant details: diagnostic output and logs are potentially sensitive, so redact values and never paste raw logs.
