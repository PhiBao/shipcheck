# Demo fixtures — seeded epic (labeled, manual)

Purpose: reproducible rehearsal data for ShipCheck on a fresh dev/demo
site. **Fixtures are seeded Jira/Confluence content only** — ShipCheck
code always computes signals live from that content (no hardcoded demo
path in code). Never seed a judge's production site; use a demo/dev site.

## Expected panel result for DEMO-42

- **Blockers (2):** `DEMO-101` ownerless bug; `DEMO-102` story missing QA.
- **Stale docs (1):** Spec page linked from `DEMO-109`, edited before
  `DEMO-109` was resolved (shippedSince ≥ 1).
- **Ownership (1):** `DEMO-101 → Priya` (assignee of Done sibling
  `DEMO-109` in the seeded data — use your demo user's accountId).

## Seed steps (manual, ~15 min on demo site)

See `scripts/seed-epic.md` for clicks. Order matters for staleness:
create + link the Spec page **before** resolving `DEMO-109`.

1. Create project `DEMO` (team-managed Software), epic `DEMO-42`.
2. Children: `DEMO-101` Bug (no assignee, In Progress), `DEMO-102` Story
   (assignee = you, no QA subtask, In Progress), `DEMO-109` Story
   (assignee = Priya demo user or second demo user).
3. Confluence: create page "DEMO release spec" in the DEMO space. From
   `DEMO-109`, add a Confluence link (issue **Link** → Confluence page,
   or Add link with the page URL as Remote Link).
4. Transition `DEMO-109` to Done (sets resolution date after the page edit).
5. Open `DEMO-42` → Apps → ShipCheck. Expect the results above.
   If counts differ, check: assignees, QA subtask absence on `DEMO-102`,
   Done status/resolution on `DEMO-109`, page link on `DEMO-109`.

## Cache & variants

- Panel caches 10 min per epic; use **Re-check** after seeding edits.
- PR blockers need the optional repo connection (T12) — without it the
  panel shows the native-mode hint and PR sections stay empty (by design).
- TWG query key appears in the footer only after the T03 spike registers
  the persisted query post-login.
