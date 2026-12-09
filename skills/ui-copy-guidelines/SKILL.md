---
name: ui-copy-guidelines
description: "Apply zero-narrative-UI copy rules to interface text: delete self-narration, implementation leaks, echo subtitles and redundant status chrome, and keep only destructive consequences, hidden constraints and actionable errors. Use when writing or reviewing UI copy, labels, empty states, helper text or status indicators in any interface."
---

# UI Copy Guidelines

Adapted from the Spellbook prompt "Remove narrative UI" (https://spellbook.to/prompts/14).

Treat every word in the UI as a tax on the user's attention. The interface communicates through layout, hierarchy, affordances and live data, never by narrating itself.

## Kill list

Delete on sight:

1. **Self-narration and meta-instructions.** Never explain what a screen, panel or button does if its title or contents already show it.
   - Kill: "Manage your account settings and preferences below", "Use this dashboard to monitor…", "Click Save to apply your changes", "Select an option from the dropdown".
2. **Backend and implementation leaks.** Never mention libraries, databases, protocols, architecture or AI mechanics in user-facing copy unless the user directly configures them.
   - Kill: "Powered by SQLite WAL", "Synced via WebSockets", "Cached locally", "Real-time diff engine", "AI-assisted workflow", "Rendered with WebGL".
3. **Echo subtitles and stacked labels.** Never stack title + subtitle + description + helper text. If a heading is clear, do not add a subtitle that rephrases it in a longer sentence.
   - Kill: `Notifications` + "Control how and when you receive alerts." Keep only `Notifications`.
4. **Empty-state essays and cheerleading.** Empty states get 1–3 words plus a single action if applicable. No pep talks, exclamation marks or onboarding pitches.
   - Kill: "Looks like you don't have any projects yet! Create your first project to unlock your workflow!" Replace with `No projects` + `[New project]`.
5. **Redundant status chrome.** Do not add badges, pills or footers announcing that normal things are working (`Active`, `Live`, `Synced`, `Ready`, `Connected`, `Up to date`). Software is silently competent: surface status only when something is loading, degraded or broken.
6. **Redundant microcopy under controls.** If the label and placeholder already make the input obvious, omit the helper text underneath.

## Decision tests

Apply to every string:

- **The delete test.** If this text is deleted, does the user lose information they cannot immediately infer from the surrounding UI? If no, delete it.
- **The label-only default.** Prefer `Noun` or `Verb + Noun` over full sentences: `Save`, not `Save your changes`; `API Keys`, not `Manage your API keys`.
- **One surface, one signal.** Show the data itself, not a sentence introducing the data.

## Keep

Do not strip:

- **Irreversible and destructive consequences.** The exact impact of deleting, resetting or revoking something.
- **Hidden constraints.** Limits the user cannot guess before failing: `Max 25 MB`, `UTC`, `⌘K`, required formats.
- **Actionable errors.** What failed and what to do next, stripped of apologies and filler.

## Applying

- **Reviewing:** read the named files or screens, collect every user-facing string, run the decision tests, and report findings grouped by kill-list item with the replacement text. Change files only when asked.
- **Writing:** draft labels first, then justify every additional string against the delete test before adding it.
- Project style guides and glossaries win where they set terminology; these rules govern how much copy exists, not which words the project uses.
