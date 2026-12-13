# OpenAI Codex

Documentation paths checked 2026-12-13. `CODEX_HOME` can change the Codex home directory. Project layers can depend on project trust; verify actual loading.

| Surface | Global | Project / workspace |
| --- | --- | --- |
| Instructions and rules | `$CODEX_HOME/AGENTS.md` or `AGENTS.override.md` (normally `~/.codex/`); managed files may also apply | `AGENTS.override.md` and `AGENTS.md` from repository root through the current directory |
| Skills and commands | `$HOME/.agents/skills/`, `/etc/codex/skills/` | `.agents/skills/` from current directory up to repository root |
| Agents | `~/.codex/agents/` | `.codex/agents/` |
| MCP | `$CODEX_HOME/config.toml` | `.codex/config.toml` |
| Hooks | `$CODEX_HOME/hooks.json`, `/etc/codex/hooks.json`, or `[hooks]` in config | `.codex/hooks.json` or `[hooks]` in config |
| Permissions and settings | `$CODEX_HOME/rules/*.rules`; layered config | `.codex/rules/` (trusted projects); `.codex/config.toml` |

Read-only diagnostics include `codex doctor`, `/debug-config`, `/status`, `/hooks`, `/mcp`, `/skills`, and `codex execpolicy`. `codex doctor` includes installation checks; ignore those as out of scope. Avoid printing configuration values or policy contents that may contain sensitive data.

Official docs: [AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md), [skills](https://learn.chatgpt.com/docs/build-skills), [subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents), [MCP](https://learn.chatgpt.com/docs/extend/mcp), [hooks](https://learn.chatgpt.com/docs/hooks), [config](https://learn.chatgpt.com/docs/config-file/config-basic), [rules](https://learn.chatgpt.com/docs/agent-configuration/rules), [developer commands](https://learn.chatgpt.com/docs/developer-commands).

Do not assume project `.codex/` settings or rules are active in an untrusted project. Confirm trust and loaded state using the current diagnostic output.
