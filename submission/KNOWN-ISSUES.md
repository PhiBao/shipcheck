# KNOWN-ISSUES.md — Gate 3 disclosures (what is blocked/weaker, and where README says so)

## Founder blockers (must clear before submitting)

1. **Atlassian login — RESOLVED 2026-12-12; sharing link remains.** Token in
   `.env` verified via `forge whoami`; app registered in ShipCheck space
   (ARI `405fbaf8-…`); lint clean (CLI 16.1); deployed dev+prod v2.0.0;
   installed Jira+Confluence on demo site `one-atlas-qvtr.atlassian.net`.
   Remaining: founder generates the judge Sharing link in Console
   (Distribution — no CLI command), TWG persisted-query registration
   (attempted 2026-12-12 in Query Builder: generic execution errors —
   see docs/spike-twg-read.md), MCP Studio listing check, video, public
   repo push, attestations. Panel/agent/write-path E2E verified live
   2026-12-12 on the demo site (MSD-4 lifecycle; subtasks MSD-19/MSD-20
   created on demo data). If TWG registration stays blocked, declare the
   MCP bonus instead at Gate 3 (founder decision).
   README disclosure: Verification + Running (live proof “added at Gate 3”).
2. **Video not made (by rule).** Event requires <5-min public YouTube.
   Per AGENTS.md §23 the agent must not script/record — founder decides
   form and records after reviewing this pack. Rehearsal beats in
   `docs/rehearsal.md` are the plan.
3. **Repo is local only.** 23 commits in `/home/kiter/codegeist`, no remote.
   Founder: push to a public GitHub repo and use that URL in Devpost.
4. **Attestations + submitter fields** (type/country/province/org, age/
   jurisdiction/employee checkboxes, skills/reuse answers) are founder-only.

## Verify-on-login product risks (code ready, shapes unconfirmed live)

- TWG persisted-query Cypher relationships (`src/twg/query.cql` candidates)
  and connector objectType `atlassian:pull-request` fields must be validated
  in Query Builder; panel falls back to native join meanwhile (README
  Verification/Limitations disclose this).
- Jira `parent =` JQL + `/search/jql` pagination and Confluence scope
  (`read:confluence-content.all`) to confirm via `forge lint --fix` + tunnel.
- Forge handler paths (`resolvers/index.handler`, `rovo/actions.*`,
  `twg/connector.*`) to confirm at first successful lint/deploy.
- `app.rovo` metadata required for `rovo:skill` deploys from Jan 5, 2027 —
  TODO in `manifest.yml`; add at login lint iteration.
- Bonus declaration: claim Teamwork Graph only if spike passes live;
  otherwise switch declared bonus to MCP (both implemented).

## Known product limitations (disclosed in README)

- Ownership = Done-sibling-assignee heuristic (v1); PR→issue = regex
  heuristic; PR approval never fabricated; 200-issue/50-link caps with
  truncation surfaced; audit waiver: 10 upstream Atlassian transitive
  vulns at latest versions (SECURITY.md, re-check at submission).

## Mocked vs real

Nothing mocked on the core signal path. Unit tests mock Forge SDKs/clients
(test doubles only). Demo states (`?shipcheckState=`) and seeded DEMO
content are labelled fixtures for rehearsal (AGENTS.md §15).
