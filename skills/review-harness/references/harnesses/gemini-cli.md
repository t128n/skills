# Gemini CLI

Paths checked 2026-12-13 against the official docs linked per row. Instruction filenames can be configured (for example, `AGENTS.md`); verify the active configuration rather than assuming `GEMINI.md`. A configured filename or discovered file does not establish that it was loaded.

| Surface | Global | Project / workspace |
| --- | --- | --- |
| [Instructions](https://geminicli.com/docs/cli/gemini-md/) | `~/.gemini/GEMINI.md` | `GEMINI.md` in workspace and parent directories; just-in-time files in subdirectories; configured instruction filenames |
| [Skills and commands](https://geminicli.com/docs/cli/skills/) | `~/.gemini/skills/`, `~/.agents/skills/` | `.gemini/skills/`, `.agents/skills/` |
| [Agents](https://geminicli.com/docs/core/subagents/) | `~/.gemini/agents/` | `.gemini/agents/` |
| [MCP](https://geminicli.com/docs/tools/mcp-server/) | `mcpServers` in settings | `mcpServers` in settings |
| [Hooks](https://geminicli.com/docs/hooks/) | `settings.json` | `.gemini/settings.json` |
| [Permissions and settings](https://geminicli.com/docs/reference/policy-engine/) ([configuration](https://geminicli.com/docs/reference/configuration/)) | `~/.gemini/policies/*.toml`, `~/.gemini/settings.json`; system settings may apply | `.gemini/policies/*.toml`, `.gemini/settings.json` |

**Verify loaded:** read-only diagnostics include `/memory list`, `/hooks`, `/mcp`, `/skills`, `/policies`, and `/permissions`; see [commands](https://geminicli.com/docs/reference/commands/). Report only the redacted fact needed for a finding if a diagnostic shows a secret or personal value.
