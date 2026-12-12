# T03 spike — Teamwork Graph read (persisted query)

**Result: BLOCKED (not FAIL) — needs founder Atlassian login.** No PASS claimed.

> **Update 2026-12-12:** login verified (`forge whoami` OK), app registered,
> lint clean on CLI 16.1, deployed dev+prod v2.0.0, installed on demo site.
> Remaining spike steps: register `shipcheck_epic_signals` in Query Builder,
> set `SHIPCHECK_QUERY_KEY`, run echo + epic query. Still no PASS claimed.

## What was tried (3 genuine attempts, T02)

1. `npx @forge/cli lint` → analytics prompt in non-TTY; fixed with `forge settings set usage-analytics false`.
2. CLI 16.1.0 (latest) → `Unsupported Node.js version… ^22.23.4 || ^24.22.1` vs local v22.14.0; pinned CLI 14.2.0 instead (≥13.3 required).
3. `npx @forge/cli deploy -e development` → exact error:

   > `Error: Not logged in. If a local keychain is available, run forge login, otherwise set environment variables before trying again.`

   Checks: no `~/.local/share/Atlassian/Forge/credentials.json`; `FORGE_EMAIL`/`FORGE_API_TOKEN` unset. Token must come from the founder's Atlassian account (scoped token, Forge app selected) — never invent/paste into repo/chat.

## Assets written (real code, runs after login)

- `src/twg/query.cql` — draft persisted Cypher (`shipcheck_epic_signals`), relationships marked CANDIDATE.
- `src/twg/spike-read.js` — `spikeEcho()` (proven `requestTeamworkGraph` echo pattern) + `spikeEpicSignals(epicAri)` (`customQuery` GraphQL, placeholder key with loud guard).

## Founder steps to complete the spike (~15 min)

1. `export FORGE_EMAIL=… FORGE_API_TOKEN=…` (or `npx @forge/cli login`), then `npx @forge/cli deploy -e development && npx @forge/cli install --demo-site`.
2. Declare scopes in `manifest.yml` for every type read (e.g. `read:graph:issue:jira`, `read:graph:page:confluence`, `read:graph:user:atlassian`) and grant as org admin; wait ~1 min for propagation.
3. Open Query Builder for your site; validate/adjust `query.cql`; save as persisted query for this app; copy `queryKey` into `spike-read.js`.
4. Run echo + epic query via tunnel/logs; record counts/latency here.
5. **PASS** = real rows with links on a fresh site, no EAP. **FAIL** = silent-empty/scope-block/EAP after scope fixes → fallback (already designed): native JQL/CQL join is core (T06); declare **MCP** bonus instead of TWG at Gate 3.

## Fallback invoked in design (DECISIONS §6)

T06 resolver merges optional TWG result with native Jira/Confluence reads; missing scope/empty TWG never breaks the panel. Declared bonus (TWG vs MCP) is decided only after this spike passes at Gate 3.

## Update 2026-12-12 — Query Builder attempt (browser, logged in)

- Opened Query Builder for site `one-atlas-qvtr` (no login gate).
- Draft `MATCH (epic:JiraWorkItem {ari: $id}) RETURN collect(distinct epic) AS epic`
  executed without `$id` param: 0 results + error flag.
- Clean param-free `MATCH (w:JiraWorkItem) RETURN w LIMIT 5`: same generic
  error (“There was an issue running this query, please reach out to
  Atlassian Support”), 0 results.
- **No persisted query registered; no PASS claimed.** Next step needs schema
  discovery (Query Assistant / object-type docs for exact labels + ARI
  format) or Atlassian support — founder/Gate 3 decision: persist TWG bonus
  effort vs declare MCP bonus (already implemented + lint-clean).

## Update 2026-12-12 (later) — REGISTERED + LIVE (PASS)

Schema learned from docs + validation errors:
- Cypher label `JiraWorkItem` resolves to node type `JiraIssue`; filtering by
  `{key: ...}` fails ("Field 'key' does not exist") — filter by `{ari: $epicAri}`.
- ARI format confirmed live: `ari:cloud:jira:<cloudId>:issue/<numericId>`
  (MSD-4 = issue/64266 on cloud 1a852750-…).
- Relationship: `jira_work_item_has_child_jira_work_item` (docs example).

Registered via Query Builder Save flow (REST with API-token basic auth
returned 401; browser-session REST was CORS-blocked; UI save worked):
- Name `shipcheck-epic-children`, app shipcheck, param `$epicAri` (ARI, required)
- **queryKey `017c81cb-47b2-428d-aa84-def07084d49c`**
- Query text in `src/twg/query.cql`; execution in `src/twg/spike-read.js`.

Live execution proof:
- Query Builder execute for MSD-4 returned children incl. MSD-19.
- Panel (prod v3.x) footer: `TWG 017c81cb… (1 child)` for MSD-4;
  Forge log: `TWG children epic=MSD-4 keys=MSD-19`. Story parent links
  (MSD-6) are not in this relation — native JQL join remains primary.
- Connector write: Admin Connected apps → ShipCheck PR Mirror CONNECTED;
  sync log `success=true accepted=31` (1 repository + 30 PRs) after fixing
  scope trio (`delete:object:jira`), SDK PullRequestObject shape, and
  ingesting the repository entity in the same batch.
