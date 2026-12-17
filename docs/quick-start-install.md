# Quick start: Install skills

Install the published [skill pack](learn.md#skill-pack-and-discovery-index) into your coding agent in one command.

## Steps

1. Run the `skills` CLI against the published [discovery index](learn.md#skill-pack-and-discovery-index):

   ```sh
   npx skills add https://t128n.github.io/skills/ -g
   ```

2. Select the [skills](learn.md#skill) you want to install when prompted.

## Result

Your agent discovers and loads the selected skills globally from the installed directory.

## Web plugins

Download the native plugin archive for your platform. Both archives include the full built skill pack (own and locked external skills), including supporting files.

| Platform | Archive | Install |
| --- | --- | --- |
| ChatGPT | [ChatGPT ZIP](https://t128n.github.io/skills/t128n-skills-chatgpt.zip) | [Submit a skills-only plugin](https://developers.openai.com/plugins/deploy/submission) through the OpenAI developer portal, then publish after approval. Eligible workspace admins can also upload a plugin in the admin console. |
| Claude | [Claude ZIP](https://t128n.github.io/skills/t128n-skills-claude.zip) | In [Plugins](https://claude.ai/plugins), select Add → Upload plugin and upload the ZIP. |

The GitHub repository also provides marketplaces for the **own skills only** (the external skills are assembled at build time, not checked into Git):

- Claude: Plugins → Add → Add marketplace → `t128n/skills`.
- ChatGPT: eligible workspace admins can [import a marketplace from GitHub](https://help.openai.com/en/articles/20001504-importing-and-syncing-plugin-marketplaces-from-github). Select `t128n/skills`, leave Path empty and use the default branch. The marketplace also works in supported local Codex/ChatGPT desktop clients.

Use either the repository marketplace for own skills or the ZIP for the full pack; they share a plugin name. Marketplace import requires an eligible account and is not public-directory publication.

Plugin packaging does not make local CLI tools, repository access, desktop automation or specific agent features available in web chat. Review each skill's prerequisites, upstream licensing and platform scan findings before installing or submitting it.
