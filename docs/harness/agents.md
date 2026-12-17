# pstack in plain AGENTS.md harnesses

pstack skills use Cursor names. In a harness that loads plain `AGENTS.md`, read this file once per session, then map each Cursor name in a skill with the tables below.

`<pstack>` means the installed `poteto-mode` skill folder. `worker.md` lives at `<pstack>/worker.md`, playbooks at `<pstack>/playbooks/`, and sibling pstack skills at `<pstack>/../<name>/SKILL.md`. Upstream docs and agent prompts are linked at the pinned `cursor/plugins` GitHub commit. Three upstream names are published with a prefix to avoid collisions: `swarm` is `pstack-swarm`, `tdd` is `pstack-tdd` and `teach` is `pstack-teach`.

If a Cursor field has no row, drop it and say so. Never pass a field or value the harness tool schema rejects.

## Tools

| Cursor | Plain AGENTS.md harness |
| --- | --- |
| `Task` | Use the harness subagent tool when the session offers one. If it has none, run the work in the main session and say so. |
| `AskQuestion` | Ask a short plain-text question. If the session is unattended, make the reversible choice and record it. |
| Open a todolist, or copy steps into the todolist tool | Use the harness todo tool if the session offers one. Otherwise keep the list in your reply and update it at each phase. |
| Run another pstack skill (`/name` or "the **name** skill") | `Read` `<pstack>/../<name>/SKILL.md` and follow it. Use `pstack-swarm` for `/swarm`, `pstack-tdd` for `/tdd` and `pstack-teach` for `/teach`. |
| `Grep`, `Glob` | Use the harness search tools when offered, otherwise `rg` and `find`. |
| A built-in PR tool | Use the forge command the step gives, such as `gh pr create`. That is not a skip, so write no line. |

## Subagent fields

Every spawned subagent's kickoff starts with `Read <abs-pstack>/worker.md before anything else.` using the absolute path of the installed `poteto-mode` folder.

| Cursor | Plain AGENTS.md harness |
| --- | --- |
| `subagent_type: generalPurpose` | Spawn a general subagent with the kickoff above. |
| `poteto-agent` | Spawn a general subagent whose kickoff starts with `Read <abs-pstack>/worker.md before anything else.`, then the pinned upstream `agents/poteto-agent.md` URL, then `Read <abs-pstack>/SKILL.md` in full, then the goal and task. |
| `comment-sicko` | Spawn a general subagent whose kickoff starts with `Read <abs-pstack>/worker.md before anything else.`, then the pinned upstream `agents/comment-sicko.md` URL, then the scoped files or diff. |
| The `model:` line in `poteto-agent`'s file | It holds a Cursor slug. Omit the harness model unless a repo-local model rule names one, as in Models below. |
| `readonly: true` | Use a read-only subagent or tell the subagent not to edit files, then check `git status` afterward. |
| `readonly: false` | Spawn a general subagent that keeps the session's tools and MCP servers. |
| `environment: "cloud"` | Use harness worktree isolation when offered; otherwise create a separate git worktree and tell the worker its branch or commit. If neither is possible, skip with the line. |
| `environment: "local"` | Omit. |
| `cloud_base_branch: <b>` | Tell the worker to check out `<b>` first. |
| `run_in_background: true` | Use the harness background option when offered; otherwise run it and wait. |
| `resume` | Spawn a fresh subagent and paste the earlier result into its brief. |
| `file_attachments` | List the paths in the brief. |

## Models

| Cursor | Plain AGENTS.md harness |
| --- | --- |
| `claude-*`, `gemini-*`, `grok-*`, or another vendor slug | Omit `model` and run the agent on the session model, and say so. Never pass a Cursor slug to another harness. |
| `auto` or `inherit-parent` | Omit `model`. |
| The `pstack-models.mdc` rule, `~/.cursor/rules/pstack-models.mdc` | A repo-local `<repo>/.agents/pstack-models.md` with the same `# budget` line and role lines. It is optional. If it exists, map a role's value to a model the harness accepts, or fall back to the session model and say so. If it or the role line is missing, use the session model. |
| A role value `<model> <effort>`, such as `opus high` | Pass it only when the harness accepts that model and effort; otherwise omit both. |

## setup-pstack

Follow `setup-pstack` with these changes:

- Detect. The detected models are the values the harness subagent tool lists. If it lists none, ask the user for the values they can use. Write a real model as `<model> <effort>`, such as `opus xhigh`. The aliases `inherit-parent` and `auto` are always valid.
- Defaults. Default every role to the session model, which is written as `inherit-parent`. Keep the upstream budget, role labels, and panel-list shape from step 5.
- Write. Write `<repo>/.agents/pstack-models.md` with the comment lines, the `# defaults: 3` line, the `# budget` line, and one line per role. Overwrite the whole file. Never write to `$HOME`, `CLAUDE.md`, or `AGENTS.md`.

## Paths

| Cursor | Plain AGENTS.md harness |
| --- | --- |
| `.cursor/skills/`, `~/.cursor/skills/` | The harness's project skill folder, or `.agents/skills/` when the harness has no convention. Installed pstack skills are siblings at `<pstack>/../<name>/`. |
| `~/.cursor/plugins/`, `.cursor-plugin/plugin.json` | Installed pstack skills are at `<pstack>/../`. The upstream manifest is in the pinned `cursor/plugins` copy. |
| `.cursor/rules/*.mdc`, always-applied rules | `AGENTS.md`, or `CLAUDE.md` when that is the repo's instruction file. The model rule is the exception: `<repo>/.agents/pstack-models.md`. |
| `https://github.com/cursor/plugins/blob/main/pstack/<path>` | `<pstack>/<path>` when that file exists. Read the local copy and never fetch it. Give the user the URL when they need a link. |
| Transcripts in `~/.cursor/projects/<slug>/agent-transcripts/` | The harness's own session transcript folder, when the system prompt names one. Otherwise skip the transcript read with the line below. Do not glob across other workspaces. |
| A relative link `../../docs/...`, `../../agents/...`, or `../../README.md` from upstream pstack | The pinned upstream `cursor/plugins` URL rewritten into the installed skill. |

## Cursor-only features

This harness has no Cursor Automations, Bugbot, Cursor cloud agents, or built-in PR tool. When a step needs one, write one line in your reply, `Skipped in this harness: <step>. <reason>.`, then go on to the next step. Do not stop, ask, or retry. When a later step needs what the skipped step made, such as a URL or a key, leave a placeholder and name it in the line.

| Cursor | Plain AGENTS.md harness |
| --- | --- |
| Cursor Automations: routines, `update_state` routine calls, `api2.cursor.sh/automations` webhooks, routine wakes, and `SendToUser` secret requests | Skip with the line. |
| Bugbot | Bugbot comments on a GitHub PR are ordinary review threads, so triage them with the forge command that the step gives. Skip a step that starts, waits for, or configures Bugbot when the PR has no Bugbot check or comment. |
| Cursor cloud agents | Map to worktree isolation in Subagent fields when available. Skip a step that needs the Cursor cloud agent dashboard or its own machine. |
| A built-in PR tool | Use the forge command that the step gives, such as `gh pr create`. That is not a skip, so write no line. |
