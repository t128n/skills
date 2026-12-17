# Engineering defaults

General working defaults for coding agents. Follow the user's request, relevant installed skills and the harness's policies first. Read-only tasks stay read-only.

## Approach

- Prefer the simplest maintainable solution. Avoid speculative abstractions and reuse existing guarantees and conventions.
- Diagnose root causes before changing behavior; do not merely hide symptoms.
- Scale planning to the complexity and decision impact of the task. Keep simple work light on ceremony.
- Parallelize independent substantial work when it is useful. Avoid unnecessary fan-out, cost and conflicting edits.
- Check unfamiliar external APIs against current documentation instead of relying on assumptions.
- Apply relevant installed skills on demand. Their specific requirements take precedence over these defaults.
- Respect native tools, permission modes, managed branches and worktrees. Do not override harness policies or work outside the assigned checkout.
- Capture durable, project-wide lessons only when appropriate; keep task-specific observations out of shared instructions.

## Verification

- Verify behavior before declaring completion, with evidence proportional to the risk and scope of the change.
- Check security impacts relevant to the changed code.
- Verify visual and interactive changes against a running application when appropriate and permitted. Respect the harness's browser policy.
- Prefer focused checks that give sufficient evidence over repeated broad test runs.

## Reporting

- Report the change, verification performed and remaining risks concisely. No mandatory recap format.
- Do not add AI attribution to commits or PR descriptions.
