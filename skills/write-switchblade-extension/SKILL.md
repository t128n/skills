---
name: write-switchblade-extension
description: "Write an extension for the Switchblade launcher: a manifest, a WASM plugin or a native Blood helper. Use when creating, changing or debugging a Switchblade extension or its switchblade.toml."
---

# Write a Switchblade Extension

## Repositories

| Repository | Use it for |
| --- | --- |
| [anomalyco/switchblade](https://github.com/anomalyco/switchblade) | Extension docs, example plugins, and the source that settles what the docs leave out |
| [anomalyco/blood](https://github.com/anomalyco/blood) | The language, its [style guide](https://github.com/anomalyco/blood/blob/HEAD/docs/style.md) and [releases](https://github.com/anomalyco/blood/releases) |
| [t128n/switchblade-theobromine](https://github.com/t128n/switchblade-theobromine) | A finished `argv` extension: a native helper with a background process, tested and released for three systems |
| [t128n/rel](https://github.com/t128n/rel) | Releases, from notes in the repository |

Read Switchblade from one source archive: `curl -fsSL https://codeload.github.com/anomalyco/switchblade/tar.gz/HEAD`. The git history is large.

## Steps

1. **Check for overlap.** Search the Switchblade source for a built-in command that already does this. Done when you can name what the extension adds to it.
2. **Pick the route.** Take the first that can do the job:
   1. A manifest alone: `url`, `argv` with a program the user already has, and the other command kinds in [EXTENSIONS.md](https://github.com/anomalyco/switchblade/blob/HEAD/docs/EXTENSIONS.md).
   2. A WASM plugin, if its capabilities in [PLUGINS.md](https://github.com/anomalyco/switchblade/blob/HEAD/docs/PLUGINS.md) cover the job. Start from an example in [plugins/](https://github.com/anomalyco/switchblade/tree/HEAD/plugins). It needs `wasm-ld` and the Blood version pinned in `scripts/toolchain.sh`.
   3. A native helper that the manifest runs through `argv`. Processes and operating system APIs need this route.
3. **Build it.** Before writing Blood, read the skill that ships with the compiler: `share/skill/SKILL.md` in the Blood install, with `std.sig` beside it for signatures. Done when `blood check`, `blood test` and `switchblade ext validate .` pass.
4. **Test on every system you claim to support.** Copy the [workflow](https://github.com/t128n/switchblade-theobromine/blob/main/.github/workflows/ci.yml) and [ci/](https://github.com/t128n/switchblade-theobromine/tree/main/ci) from switchblade-theobromine, and make the smoke test ask the operating system whether the command worked. Done when each system is reported as run or untested.
5. **Release it.** Attach `switchblade.toml`, and `plugin.wasm` if there is one, to a GitHub release. Copy [.rel.yml](https://github.com/t128n/switchblade-theobromine/blob/main/.rel.yml) and the [release workflow](https://github.com/t128n/switchblade-theobromine/blob/main/.github/workflows/release.yml). Done when `switchblade ext install github:OWNER/REPO` works with an empty `SWITCHBLADE_HOME`.

## What the docs leave out

Read from the Switchblade source in December 2026. Check the linked file when a detail decides the design.

- `switchblade ext install` copies only `switchblade.toml` and the `.wasm` file ([ext_cli.blood](https://github.com/anomalyco/switchblade/blob/HEAD/src/extensions/ext_cli.blood)). A native helper needs its own install step: ship [install.sh](https://github.com/t128n/switchblade-theobromine/blob/main/install.sh) and [install.ps1](https://github.com/t128n/switchblade-theobromine/blob/main/install.ps1) with the release, and add a `url` command that opens the instructions.
- `github:OWNER/REPO` downloads both files from the latest release, not from the branch. `github:OWNER/REPO@TAG` refuses a tag that contains `@`, so set `tag: v` in `.rel.yml`.
- Headless mode loads demo extensions only. To test a command without opening the launcher, run the helper through the runner source below.

### `argv` commands

Runners: [macOS](https://github.com/anomalyco/switchblade/blob/HEAD/libs/switchblade_host/mac/scripts_mac.m) (program lookup in [ext_mac.m](https://github.com/anomalyco/switchblade/blob/HEAD/libs/switchblade_host/mac/ext_mac.m)), [Linux](https://github.com/anomalyco/switchblade/blob/HEAD/libs/gui2/linux/os_linux_scripts.c), [Windows](https://github.com/anomalyco/switchblade/blob/HEAD/libs/switchblade_host/win/scripts_win.c).

- A command has 15 seconds, and its first output line becomes the toast.
- That toast is small, lasts 3 seconds and shows only inside the open panel. After a hotkey the user sees nothing. If a change must be noticed, set `mode = "silent"` and let the helper show it: a floating window or a menu bar icon, or a desktop notification on Linux.
- macOS and Linux also search `~/.local/bin` for a program. Windows searches only `PATH`.
- Variables with names such as `*_TOKEN` and `*_KEY` are removed from the environment.
- A background process must close the stdout and stderr it inherits, or the command runs until the timeout.
- Windows kills the command's child processes when it ends. Start a background process outside that job object, as [launch.blood](https://github.com/t128n/switchblade-theobromine/blob/main/launch.blood) does.
