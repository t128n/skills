---
name: to-issue
description: "Shape a discussion, note or defect into a flat Issue (Lean Brief) or Defect that meets the Definition of Ready, and publish it after confirmation. Use when asked to turn a conversation into an Issue, shape an item from a brief, draft a defect, or verify an Issue is ready to delegate."
---

# To Issue

Turn a discussion, incident, or note into a **single, flat Issue** that one lead agent can take, execute, and verify.

We follow a flat 2-tier work management model:
- **Initiative / Project:** A multi-day initiative or architectural change. Documented as a 1–2 page RFC/design doc in git `docs/` or wiki (`write-rfc`), not as a deep ticket hierarchy.
- **Issue:** The single, flat unit of tracked work in the team tracker (Orbit, GitHub, Jira, GitLab). An Issue is a concrete feature slice or task with an observable verification command.
- **Checklist (Sub-backlog):** Execution steps managed *within* the Issue (as a Markdown checklist or comment loop), not tracked as separate tickets. Split into multiple tracker issues only when work can be performed truly in parallel by different people or systems.
- **Defect:** A lower-bar Issue focused on symptoms, affected systems, and evidence.

## Modes

- **Create Issue** (`/to-issue`): Draft a flat Issue from the current conversation or note.
- **Draft Defect** (`/to-issue defect`): Draft a Defect when the item represents a bug, regression, or incident.
- **Slice Issue** ("this Issue is too big"): Split an oversized Issue into smaller, independent vertical slices.
- **Check Readiness** ("is this ready?"): Evaluate an Issue against the Definition of Ready without publishing.

## Process

1. **Gather context.** Read the conversation, notes, linked documents, and repository architecture. Use domain vocabulary. Identify whether the item is a standard Issue (Lean Brief) or a Defect.
2. **Slice vertically.** Every Issue must be a narrow but complete slice delivering verifiable value independently. Never slice horizontally by technical layer (e.g., "database only" or "frontend only"). Avoid points, estimates, cycles, or sizing.
3. **Draft with template.**
   - Standard Issue: Follow [references/issue-template.md](references/issue-template.md). Define Goal, Context, Constraints, and Verification.
   - Defect: Follow [references/defect-template.md](references/defect-template.md). Record Symptom, Affected system, and Evidence.
   - Never invent missing facts. When details are missing, state them explicitly under an `## Open questions` section or clarify with the user.
4. **Check readiness.** Verify against the Definition of Ready (see below). If gaps exist, report the missing requirements instead of publishing an unready item.
5. **Confirm with user.** Present the complete draft (title, type, summary, and verification method). Await human confirmation before writing to any external tracker.
6. **Publish.** Send the approved draft to the configured tracker (see Publishing).

## Definition of Ready

An **Issue** is ready when:
- **Goal:** The desired outcome and why it matters are explicit.
- **Context:** Relevant links, systems, and background are referenced.
- **Constraints:** Boundaries, out-of-scope elements, and non-goals are defined.
- **Verification:** An exact command, automated test, or observable behavior proves completion.
- **Independence:** A lead agent can execute and verify it without depending on unmerged work outside declared blockers.

A **Defect** is ready when:
- **Symptom:** What went wrong and what was expected instead are clear.
- **Affected system:** The target repository, service, or environment is named.
- **Evidence:** Concrete logs, reproduction steps, or error traces are provided where available.

## Templates

- Issue (Lean Brief): [references/issue-template.md](references/issue-template.md)
- Defect: [references/defect-template.md](references/defect-template.md)

## Publishing

Target the project's configured issue tracker (Orbit, GitHub Issues, Jira, GitLab) via MCP or CLI.

1. **Idempotency check.** Before creating, search the tracker for matching titles or source references. If an issue already exists, update it or report its link. Never create duplicate issues on reruns.
2. **Sub-backlog inside issue.** Place execution steps and checklists in the issue body or initial comment, never as separate sub-tickets.
3. **Reporting.** Return the created or updated issue link and identifier. If no tracker is configured or reachable, output the complete Markdown document.

## Output Rules

- State outcomes and verification, not tasks.
- No story points, time estimates, or sizing classifications.
- Keep execution steps as internal checklists within the issue.
