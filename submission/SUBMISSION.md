# SUBMISSION.md — Codegeist 2026 draft (NOT SENT — Gate 3 review)

Deadline: Tue Dec 22, 2026, 12:00 PM Pacific. Fields mirror the live
Devpost form fetched 2026-12-09 (`get_submission_requirements`).
`NEEDS-FOUNDER` = only the founder can answer/attest. Nothing here has
been submitted; no Devpost submission tools have been called.

## Project fields

- **Name:** ShipCheck
- **Tagline:** The release reviewer that tells you what's missing before you ship.
- **Video URL:** NEEDS-FOUNDER — public YouTube, <5 min, shows working app
  (mandatory; founder records/decides form after build review).
- **Built with:** Atlassian Forge, Jira, Confluence, Teamwork Graph, Rovo,
  MCP, TypeScript, React (UI Kit)
- **Links:** repo https://github.com/PhiBao/shipcheck ·
  privacy https://github.com/PhiBao/shipcheck/blob/main/PRIVACY.md ·
  terms https://github.com/PhiBao/shipcheck/blob/main/TERMS.md ·
  installation link NEEDS-FOUNDER (post-login:
  `forge deploy -e production` → Console Sharing) · docs: README, SECURITY.md

## Sharing / listing form values (paste-ready)

- **Company/Department:** ShipCheck
- **Customer support contact:** kiter0211@gmail.com
- **Privacy policy:** https://github.com/PhiBao/shipcheck/blob/main/PRIVACY.md
- **Terms of service:** https://github.com/PhiBao/shipcheck/blob/main/TERMS.md

## Custom questions (in form order)

1. **Submitter Type:** NEEDS-FOUNDER (Individual/Team/Organization)
2. **Submitter Country of Residence:** NEEDS-FOUNDER (verify eligibility —
   Brazil/Quebec/Russia/etc. excluded per rules)
3. **Canada province (or "N/A"):** NEEDS-FOUNDER
4. **Organization Name (or "N/A"):** NEEDS-FOUNDER
5. **Start date:** 2026-12-09 (first commit `2bdf7f8`; project created in-window)
6. **New or existing?** New
7. **If existing, explain:** n/a (new). Forge manifest + modules from day one.
8. **Installation link:** NEEDS-FOUNDER (Console → Distribution → Sharing;
   https://developer.atlassian.com/console/myapps/405fbaf8-3c0b-4b30-9ead-0b525509383a/manage/distribution
   — judge/admin installs on Jira, approves scopes, opens epic → Apps → ShipCheck)
9. **Testing instructions:** Install via link (Jira; Confluence reads for
   linked specs). Approve scopes. Open epic DEMO-42 pattern
   (`docs/demo-fixtures.md`): expect Blockers/Stale/Ownership. Optional:
   enable Rovo for agent; Connected apps → enable MCP tools for IDE clients.
   No GitHub token required for core.
10. **App ID:** `ari:cloud:ecosystem::app/405fbaf8-3c0b-4b30-9ead-0b525509383a`
11. **How project meets tech requirement:** Forge app (manifest
    `jira:issuePanel`, `rovo:agent/skill/action/mcp`, `graph:connector`)
    integrating Jira (surface + subtask writes), Confluence (spec reads),
    Teamwork Graph (persisted query + PR connector), Rovo (agent/actions).
    File/line map in README “Sponsor integration map”.
12. **Category:** Apps for Software Teams
13. **Why this track:** Release readiness for dev teams: PR blockers,
    ownerless bugs, QA gaps — the category's code-review/deployment/triage
    context, solved as one graph join instead of JQL tab-hopping.
14. **Bonus prize (single-select):** Best apps with Teamwork Graph integration
    (fallback if T03 spike FAILs on live site: Best app with Atlassian MCP —
    founder decides at Gate 3 with spike evidence). Agent/MCP tech is in the
    repo either way for grand-prize review.
15. **Marketplace bonus URL:** blank unless founder submits a listing copy
    early and provides listing/review-ticket link (ticket suffices).
16. **Forge experience (draft):** “UI Kit + resolver + Rovo/MCP scaffolding
    felt fast once logged in; sharp edges were CLI login gating even `lint`,
    Node-version floors on newer CLIs, per-type TWG scopes failing silently
    empty, and Preview metadata (`app.rovo`) churn. Would love offline
    manifest validation + scope dry-run in Query Builder tied to app ID.”
    （founder edits tone/details)
17. **AI tools leveraged (draft):** “AI coding agent (OpenCode) for spec,
    implementation, tests, and docs under founder direction; Atlassian Rovo
    at runtime for agent answers (no direct LLM API calls in app code).”
18. **Skills gained:** NEEDS-FOUNDER (suggest “A lot”)
19. **Likely to use Forge again:** NEEDS-FOUNDER (suggest “Very likely”)
20. **Age majority / eligible jurisdiction / not employee:** NEEDS-FOUNDER
    attestations (checkboxes) — agent cannot attest.

## Partner write-up (Teamwork Graph, declared)

Integrated: connector mirrors open PRs as `atlassian:pull-request` objects
with `issueIdOrKeys` associations (`src/twg/connector.js`); persisted query
`shipcheck_epic_signals` joins epic → work/pages/PRs/people for panel +
agent citations (`src/twg/spike-read.js`). Why necessary: the join *is* the
product — no single-product API can prove staleness/blockers across systems.
DX feedback: silent-empty on missing scopes + persisted-query registration
friction; native fallback kept judges unblocked. Live proof (2026-12-12):
registered key `017c81cb-…` executes in the panel (footer: TWG key + child
count for MSD-4); connector connected in Admin, ingestion accepted=31
(1 repository + 30 PRs). MCP tools also enabled in Admin as supporting stack.
