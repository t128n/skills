# Gemini CLI

Documentation paths checked 2026-12-13. Instruction filenames can be configured (for example, `AGENTS.md`); verify the active configuration rather than assuming `GEMINI.md`.

| Surface | Global | Project / workspace |
| --- | --- | --- |
| Instructions | `~/.gemini/GEMINI.md` | `GEMINI.md` in workspace and parent directories; just-in-time files in subdirectories; configured instruction filenames |
| Skills and commands | `~/.gemini/skills/`, `~/.agents/skills/` | `.gemini/skills/`, `.agents/skills/` |
| Agents | `~/.gemini/agents/` | `.gemini/agents/` |
| MCP | `mcpServers` in settings | `mcpServers` in settings |
| Hooks | `settings.json` | `.gemini/settings.json` |
| Permissions and settings | `~/.gemini/policies/*.toml`, `~/.gemini/settings.json`; system settings may apply | `.gemini/policies/*.toml`, `.gemini/settings.json` |

Read-only diagnostics include `/memory list`, `/hooks`, `/mcp`, `/skills`, `/policies`, and `/permissions`. If a diagnostic shows a secret or personal value, do not quote it; report only the redacted fact needed for the finding.

Official docs: [GEMINI.md](https://geminicli.com/docs/cli/gemini-md/), [skills](https://geminicli.com/docs/cli/skills/), [subagents](https://geminicli.com/docs/core/subagents/), [MCP server](https://geminicli.com/docs/tools/mcp-server/), [hooks](https://geminicli.com/docs/hooks/), [configuration](https://geminicli.com/docs/reference/configuration/), [policy engine](https://geminicli.com/docs/reference/policy-engine/), [commands](https://geminicli.com/docs/reference/commands/).

Do not print raw `settings.json` or policy values. A configured filename or discovered file does not establish that it was loaded.
