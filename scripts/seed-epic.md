# Seed `DEMO-42` epic — manual steps (do not auto-run against judge sites)

Prereqs: demo/dev Jira + Confluence site, ShipCheck installed
(development env via tunnel or production sharing copy).

1. **Project/epic:** Create Software project `DEMO`; create epic
   "DEMO release" (note its key, e.g. `DEMO-42`).
2. **Children** (parent = epic): Bug `DEMO-101` (leave **unassigned**),
   Story `DEMO-102` (assign to yourself, **no** QA/test subtask),
   Story `DEMO-109` (assign to a second demo user "Priya" if available,
   otherwise yourself — ownership suggestion needs a Done sibling assignee).
3. **Spec page:** In Confluence DEMO space create "DEMO release spec"
   with a few lines. Copy its URL.
4. **Link:** Open `DEMO-109` → **Link** (or ⋯ → Add link) → choose the
   Confluence page / paste URL as a web Remote Link. Save.
5. **Ship it:** Transition `DEMO-109` → Done. (Resolution timestamp now
   postdates the page edit → ShipCheck flags the spec stale.)
6. **Verify:** Open the epic → Apps → ShipCheck → expect Blockers 2
   (DEMO-101, DEMO-102), Stale docs 1, Ownership 1. Use **Re-check**
   after any seed fixes (10-min cache).
7. **Optional PR variant:** Connect a GitHub repo in the panel with an
   open PR titled e.g. "DEMO-101 fix" older than 48h → PR blocker appears.

Cleanup: delete the DEMO project issues/page when rehearsal ends.
