---
name: setup-write-like-me
description: "Set up or update the personal writing-style config that write-like-me reads at ~/.agents/write-like-me.md: writing sources, filters, explicit preferences and favorite references. Use when the user invokes /setup-write-like-me or asks to configure or change their writing style sources."
---

# Setup Write Like Me

Create and maintain the config that `write-like-me` reads: where to find the user's prior writing, which filters to apply, and which explicit preferences and favorites to honor. Run once, then again to update.

This is a user-invoked skill. Do not run it on your own.

## Scope

- In scope: documents, emails, reports, proposals, presentations and messages written in the user's name.
- Out of scope unless the user asks: PR descriptions, commit messages, issues filed for the work and newsletters. They follow their own skills and conventions. Say so if the user asks to cover them.

## File

- Default location: `~/.agents/write-like-me.md`. Ask only if the user wants another path.
- It stays on the user's machine. Never commit it or copy it into a repo.
- Store pointers and short explicit preferences only: tool and source names, filters, exclusions, favorite titles, links or retrieve IDs, and preferences the user stated. No tokens, passwords, retrieved sample bodies, excerpts, quotes, derived style summaries, confidential facts, names, customers or projects.
- If `~/.agents/writing-style.md` exists from the old setup, treat its explicit preferences as input. Write the new file and do not copy sample-derived summaries. Leave the old file in place unless the user asks to remove it.

## Process

### 1. Look first

If the config file exists, show it and ask what to change instead of starting over.

### 2. Check what is reachable

List the search and retrieve tools available in this session for the user's writing sources: mail, chat, documents, notes, or a dedicated search/retrieve tool if present. Note exact tool names, search syntax and filters; tool names may have runtime prefixes. Propose those as defaults. Do not read or copy writing content yet.

### 3. Ask, one question at a time, with a recommended default

Skip what the input already answers.

1. **Sources and filters**: which connectors, accounts, folders or labels, channels, repositories and date range to search, and what to exclude (forwards, quoted text, signatures, assistant drafts, unrelated collaborators). Default: sent mail, direct messages and documents the user authored, last two years.
2. **Languages**: which languages the user writes in. Default: the languages in the user's own writing.
3. **Sign-off per language**: the closing line and the name used. Default: none for short chat replies, the input's usual sign-off for emails.
4. **Form of address** per language, where the language has one (for example du/Sie). Default: match the recipient.
5. **Words and phrases to never use.** Default: none.
6. **Formatting and layout habits**: capitalization, headings, lists, length, structure. Default: whatever the retrieved writing shows.
7. **Favorite references**: uploaded or linked writing the user wants to set the style, with when to use it. Store title, link or retrieve ID only. Keep these distinct from the user's own prose. Default: none.

### 4. Show the draft, apply edits, then write

Show the draft using this layout, apply the user's edits, then write it. Omit lines and sections with no answer.

```markdown
# Write like me

Read by `write-like-me`. Edit freely or re-run `/setup-write-like-me`.

## Sources
- <connector or tool>: <filters, scope, exclusions>

## Favorites
- <title> — <link or retrieve_id> — <when to use it>

## Preferences
### General
- <tone, length, layout habits>

### English
- Greeting: <...>
- Sign-off: <...>
- Form of address: <...>
- Never use: <...>
- Formatting: <...>

### German
- ...
```

Tell the user where the file was written.

### 5. Verify retrieval

For each configured source, run one compact search using one to five distinctive terms likely to appear in the user's writing. Confirm at least one usable user-authored hit with a title, source link and a way to retrieve it. Refine once if it does not fit. Do not save or copy the results, and do not put excerpts in the config or the reply. If a source fails, report the limitation; do not claim it proves no prior writing exists.

## Updating

When the user corrects a draft or states a durable preference ("I prefer 'Hi' over 'Hey'"), update only `## Preferences` and say what changed in one sentence. Keep no confidential facts, sample text or quotes. Run this skill again to change sources, filters or favorites.
