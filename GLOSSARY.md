# Glossary

Each term below has one meaning across this repository and its documentation.

- **artifact**: A published file for a `skill` (`SKILL.md` or `<name>.tar.gz`) stored under `.well-known/agent-skills/` and listed in the `discovery index`.
- **build**: Generating `dist/` from `skills/`, `skills.config.json`, and `skills.lock.json` without writing to the `lockfile`.
- **discovery index**: The `.well-known/agent-skills/index.json` file conforming to Agent Skills Discovery v0.2.0.
- **external skill**: A `skill` imported from a GitHub repository or another discovery site via `skills.config.json`.
- **lockfile**: `skills.lock.json`, which pins each `external skill` to an immutable GitHub commit SHA or SHA-256 `vendor store` digest.
- **plugin source**: An `external skill` declaration that imports a whole plugin tree at one pinned commit, with renames, bundled docs and agents, and an optional harness adapter.
- **own skill**: A `skill` authored in this repository under `skills/<name>/`.
- **resolve**: Updating `skills.lock.json` to add missing dependencies and drop removed ones while keeping already-pinned entries unchanged.
- **skill**: A directory with a `SKILL.md` file (and optional supporting files) that gives an AI agent instructions for a workflow, reference, or tool integration.
- **skill pack**: The combined set of `own skill`s and `external skill`s assembled into `dist/`.
- **vendor store**: `vendor/sha256/`, which caches approved website `artifact`s by their SHA-256 digest.
