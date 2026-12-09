---
name: shipcheck-release-check
description: Check whether a Jira epic is ready to ship by listing release blockers, stale linked docs, and ownership suggestions when a user asks if an epic or release is ready, risky, or blocked.
allowed-tools: blockersForEpic staleDocsForEpic ownerSuggestions
compatibility: Requires Jira installed and Rovo enabled on the site.
---

# ShipCheck release check

Use this skill when the user asks whether an epic, release, or version is
ready to ship, why it is risky or blocked, which docs are stale, or who
should own an unassigned issue.

## Tools

- `blockersForEpic` — call first for readiness questions. Pass the epic
  key (for example `PROJ-123`) verbatim in `epicKey`. If the key is
  missing, ask for it before calling.
- `staleDocsForEpic` — call when the user asks about specs, docs, or
  documentation freshness for the epic.
- `ownerSuggestions` — call when the user asks who should own, pick up,
  or be assigned an issue.

## How to answer

1. Lead with blockers. Cite issue keys (and PR numbers) exactly as
   returned, with links when provided. Never invent keys, ages, or owners.
2. Group the answer: blockers, then stale docs, then ownership.
3. End with the next human step: confirm follow-ups in the ShipCheck
   panel on the epic. Never promise to create or assign work from chat;
   you cannot write.

## Errors

- Missing key: ask for the epic key, then retry once.
- Permission needed: relay the admin-approval guidance from the tool
  result. Do not retry repeatedly.
- No blockers / no stale docs: say so plainly for that section; do not
  pad with guesses.

## Examples

- "Is PROJ-42 ready to ship?" → `blockersForEpic`, then stale/ownership
  only if asked or clearly relevant; lead with blockers.
- "Are our specs up to date for PROJ-42?" → `staleDocsForEpic` only.
- "Who should pick up the open bugs in PROJ-42?" → `ownerSuggestions`
  plus `blockersForEpic` to name the ownerless bugs.
