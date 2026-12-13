# OpenAI Codex

Paths checked 2026-12-13 against the official docs linked per row. `CODEX_HOME` can change the Codex home directory. Project layers can depend on project trust; verify actual loading.

| Surface | Global | Project / workspace |
| --- | --- | --- |
| [Instructions and rules](https://learn.chatgpt.com/docs/agent-configuration/agents-md) | `$CODEX_HOME/AGENTS.md` or `AGENTS.override.md` (normally `~/.codex/`); managed files may also apply | `AGENTS.override.md` and `AGENTS.md` from repository root through the current directory |
| [Skills and commands](https://learn.chatgpt.com/docs/build-skills) | `$HOME/.agents/skills/`, `/etc/codex/skills/` | `.agents/skills/` from current directory up to repository root |
| [Agents](https://learn.chatgpt.com/docs/agent-configuration/subagents) | `~/.codex/agents/` | `.codex/agents/` |
| [MCP](https://learn.chatgpt.com/docs/extend/mcp) | `$CODEX_HOME/config.toml` | `.codex/config.toml` |
| [Hooks](https://learn.chatgpt.com/docs/hooks) | `$CODEX_HOME/hooks.json`, `/etc/codex/hooks.json`, or `[hooks]` in config | `.codex/hooks.json` or `[hooks]` in config |
| [Permissions and settings](https://learn.chatgpt.com/docs/agent-configuration/rules) ([config](https://learn.chatgpt.com/docs/config-file/config-basic)) | `$CODEX_HOME/rules/*.rules`; layered config | `.codex/rules/` (trusted projects); `.codex/config.toml` |

**Verify loaded:** read-only diagnostics include `codex doctor`, `/debug-config`, `/status`, `/hooks`, `/mcp`, `/skills`, and `codex execpolicy`; see [developer commands](https://learn.chatgpt.com/docs/developer-commands). `codex doctor` includes installation checks; ignore those as out of scope. Do not assume project `.codex/` settings or rules are active in an untrusted project — confirm trust and loaded state from the diagnostic output.
