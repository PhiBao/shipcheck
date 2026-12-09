---
name: shipcheck-release-check
description: Check whether a Jira epic is ready to ship by listing release blockers when a user asks if an epic, release, or version is ready, risky, or blocked.
allowed-tools: blockers-for-epic
compatibility: Requires Jira installed and Rovo enabled on the site.
---

# ShipCheck release check (T04 spike draft; finalized in T10/T18)

Use `blockers-for-epic` when the user asks whether an epic or release is
ready to ship, why it is risky, or what is blocking it. Pass the epic key
(for example `PROJ-123`) verbatim. If the key is missing, ask for it first.

Summarize the result as blockers first. Cite issue keys and links exactly
as returned. If the check reports an error or missing permission, relay
that instead of guessing.

Follow-ups (subtasks, assignments) are created only by the user in the
ShipCheck panel — never promise to create them from chat.
