# ShipCheck

<img src="assets/mark.svg" alt="ShipCheck mark" width="48" height="48"> **The release reviewer that tells you what's missing before you ship.** Favicon: [`assets/favicon.svg`](assets/favicon.svg) (teal tile, white check-wake; legible at 16px).

Forge app for Jira (+ Confluence reads) that joins an epic's work, linked docs,
pull requests, and people signals into one permission-scoped readiness panel —
with human-confirmed follow-up subtasks, a Rovo release-helper agent, and MCP
tools for AI coding clients.

- **Live app:** installation link added at Gate 3 after founder login
  (`forge deploy -e production` → Sharing link — see [Running](#running)).
- **Track:** Apps for Software Teams · **Declared bonus:** Best Teamwork Graph
  integration (agent + MCP also implemented; one bonus per submission).

## Try it in 60 seconds

1. Install ShipCheck on a Jira site via the installation link (site admin;
   approve the prompted scopes).
2. Open an epic issue → **Apps → ShipCheck**. Signals appear without setup.
3. Tap **Why?** on any row for evidence; select gaps → **Create subtasks** →
   confirm. (No epic handy? Seed one in ~15 min: `docs/demo-fixtures.md`.)

**Proof a judge can check:** repo https://github.com/PhiBao/shipcheck ·
[Privacy](https://github.com/PhiBao/shipcheck/blob/main/PRIVACY.md) ·
[Terms](https://github.com/PhiBao/shipcheck/blob/main/TERMS.md) · App ID
`ari:cloud:ecosystem::app/405fbaf8-3c0b-4b30-9ead-0b525509383a` ·
installation link (Console Sharing, added at Gate 3) ·
persisted Teamwork Graph query `shipcheck_epic_signals` — query-key prefix
shown in the panel footer once registered post-login (`src/twg/spike-read.js:59`) ·
connector objects via `graph.setObjects` (`src/twg/connector.js:119`) ·
MCP endpoint `https://mcp.atlassian.com/forge/<appId>` (`src/mcp/tools.js`,
`mcpEndpoint()`) · `npm test` (36 tests).

## Product

- **What:** A Jira issue-panel release reviewer. For one epic it reports
  **Blockers** (unreviewed linked PRs, ownerless bugs, missing QA),
  **Stale docs** (linked Confluence pages edited before linked issues shipped),
  and **Ownership** suggestions (people signals from linked Done work) — each
  with links and age, plus one-click confirmed subtasks and a copyable ship report.
- **Who:** Tech lead / release captain shipping Jira epics every 1–2 weeks
  without a dedicated release manager.
- **Problem:** Pre-ship evidence is scattered across Jira, Confluence, PRs,
  and people. Teams pay a daily JQL/tab-hopping tax and still miss stale specs
  and ownerless bugs.
- **Value:** "Can we ship?" answered with evidence in under two minutes;
  every gap becomes an assigned follow-up in one confirm step.
- **Why now:** Teamwork Graph connectors + persisted queries make the
  cross-system join a platform feature; `rovo:skill` is shippable to
  production; `rovo:mcp` exposes the same checks to Cursor/Claude.
- **Insight:** Release risk is a *join* problem, not a summarization problem.
  ShipCheck proves what's linked, what's stale, and who can unblock — Rovo
  words the answer; the graph + APIs supply the truth.

## User experience

- **Workflow:** Open epic → read 3 signal sections → open evidence (**Why?**) →
  select gaps (assignee editable) → confirm subtasks → re-check until clear.
  Ask the Rovo agent *"Why is PROJ-42 risky?"* for the same answer with
  citations, or call the checks from your IDE via MCP.
- **Activation:** First panel load on an epic (≤90s to first signal).
- **Interactions:** Opinionated list, not a dashboard. Human-confirmed writes
  only — the agent and MCP tools are read-only.
- **Differentiation:** Cross-system graph join + write-back as work.
  Summarizers and JQL dashboards either don't join or don't act.

## Innovation

What's newly possible: one permission-aware query joining work ↔ docs ↔ PRs ↔
people, rendered in-product *and* callable from coding agents, with gaps
written back as Jira work. Previously this meant manual joins, screenshots,
and Slack pings. This is not a thin wrapper: pagination/caching within Forge
limits, persisted Cypher + connector writes, skill-packaged procedures, and
per-item partial-failure handling are all implemented and tested
(`src/domain/`, `src/resolvers/index.js:42`, `src/twg/`).

## Hackathon relevance

- **Category:** Apps for Software Teams — smarter release checks, deployment
  awareness inputs (PR signals), triage that understands blockers/owners.
- **Declared bonus:** Best Teamwork Graph integration — connector writes
  (`src/twg/connector.js:119`) and persisted-query reads
  (`src/twg/spike-read.js:59`), with native Jira/Confluence fallback so the
  panel works even before graph scopes are granted.
- **Also implemented (composed stack, same submission):** Best-Agents surface
  (`manifest.yml:10` `rovo:agent`, `manifest.yml:29` `rovo:skill`,
  `src/rovo/actions.js:63`) and MCP surface (`manifest.yml:38` `rovo:mcp`).
  Only the Teamwork Graph bonus is declared (one grand + one bonus max).

### Sponsor integration map

| Sponsor tech | Job in ShipCheck | Verify in repo |
|---|---|---|
| Forge (manifest, UI Kit, resolver, KVS) | Hosts panel + backend; per-install cache/history/secrets | `manifest.yml:2`, `src/storage/history.js:11` |
| Jira | Epic surface; children search; remote links; subtask writes | `src/clients/jira.js:54`, `src/clients/jira.js:88` |
| Confluence | Linked spec reads for staleness | `src/clients/confluence.js:28` |
| Teamwork Graph | Connector PR mirror + persisted epic query; lights up Rovo/Search | `src/twg/connector.js:119`, `src/twg/spike-read.js:59`, `manifest.yml:85` |
| Rovo (agent/skill/actions) | Askable release copilot with citations; reusable playbook | `src/rovo/actions.js:63`, `src/rovo/skills/shipcheck-release-check/SKILL.md` |
| MCP (`rovo:mcp`) | Same checks for Studio agents + Claude/Cursor clients | `manifest.yml:38`, `skills/shipcheck/SKILL.md` |

### Judging criteria → evidence

- **Technological Implementation (20%):** real Jira/Confluence pagination,
  KVS caching, TWG connector/query, agent/MCP wiring; 31 unit tests. No
  hardcoded demo path (seeded *content* only — see Verification).
- **Design (20%):** single ADH-native panel, 3 sections, evidence detail,
  loading/empty/error/permission states (`src/frontend/index.jsx`).
- **Potential Impact (20%):** specific user (release captain) + weekly pain;
  demo shows problem → subtasks in 90s.
- **Innovation (20%):** graph join + write-back + IDE-callable checks;
  differs from backlog groomers/summarizers/runbook surfacers (2023–2025 winners).
- **Presentation (20%):** <5-min video script plan in Gate 3 pack; panel-first
  demo (identity in 10s, working by 90s, stale-spec surprise, proof, payoff).

## Provenance

Built during Codegeist 2026 (from Oct 27, 2026 window): all app code, tests,
docs, and this README in this repo. Reused: Atlassian platform SDKs and
Design System components (allowed providers, not prior project code); no
starter-app business logic copied. AI assistance: an AI coding agent
(OpenCode) implemented code/tests/docs under founder direction and the
discovery/build package in `~/common/discovery/codegeist2026/build/`
(specs + task list); Forge/Rovo were used as documented APIs, with no
direct LLM calls in app code (Rovo funds agent inference).

## Architecture

![Architecture](docs/architecture.png)

![Teamwork Graph join](docs/twg-join.png)

- **Frontend:** Jira issue panel (UI Kit, `@forge/react`) — presentation +
  selection/confirmation only. **Backend:** Forge resolver functions
  (TypeScript/JS, `nodejs24.x`) — orchestration, pagination, caching.
  **Domain:** pure signal logic (`src/domain/`) shared by panel, actions, MCP.
  **Integrations:** Jira/Confluence REST (`@forge/api`), Teamwork Graph
  connector + persisted query (`@forge/teamwork-graph`), KVS (`@forge/kvs`),
  optional GitHub pulls (`api.github.com`, only when connected).
- **Key decisions:** no separate server (Forge functions meet every §9
  backend requirement); UI Kit only; Rovo-funded inference (no `forge/llm`
  billing); KVS before SQL; human-confirmed writes. Details:
  `docs/spike-twg-read.md`, `SECURITY.md`.

## Running

Prerequisites: Node.js 22.x (22.23.4+) or 24.x; npm. Use the pinned CLI via
`npx @forge/cli` (bare `forge` may resolve to another tool on some machines).

```bash
npm install
npm test            # vitest — domain, resolver, actions, connector, abuse + jira-client (36)
npm run lint        # forge lint (needs login — see below)

# Founder login (scoped API token; never commit it):
#   npx @forge/cli login        (interactive), or
#   export FORGE_EMAIL=... FORGE_API_TOKEN=...
npx @forge/cli deploy -e development
npx @forge/cli install --demo-site   # seeded demo site (90 days)
npx @forge/cli tunnel                # hot reload + logs
npx @forge/cli deploy -e production  # judge build → enable Sharing in Console
```

Environment (names only, see `.env.example`): `FORGE_APP_ID`,
`GITHUB_TOKEN` (optional; normally supplied per-site in the panel, stored as
a KVS secret). Judge setup: install link → approve scopes → open an epic →
**Apps → ShipCheck** (full steps in Gate 3 submission).

## Demo

Seed `DEMO-42` (`docs/demo-fixtures.md`, `scripts/seed-epic.md`), open its
ShipCheck panel: expect Blockers 2, Stale docs 1, Ownership 1. Then
**Why?** → select → **Create subtasks** → **Copy ship report** → ask Rovo
*"Why is DEMO-42 risky?"* → call a check from Claude/Cursor via MCP.

## Verification

- **Implemented & real (no login needed to inspect):** domain logic, resolver
  orchestration with injected clients, panel states, abuse guards, connector
  transform + GitHub mapping — covered by `npm test`.
- **Live-verified on demo site (2026-12-12, browser E2E):** panel renders and
  computes real signals (MSD-4: MSD-6 missing-QA detected → evidence drawer →
  confirmed subtask MSD-20 created under MSD-6 → re-check “Nothing blocking”);
  copy-report fallback and repo-URL validation exercised; Rovo ShipCheck Helper
  answered with cited checks. Evidence: `docs/verification-msd4-clear.png`.
- **TWG live-verified (2026-12-12):** persisted query `shipcheck-epic-children`
  registered (key `017c81cb-…`) and executed by the panel (footer shows key +
  TWG child count); connector connected in Admin and synced **30 PRs,
  accepted=31** into Teamwork Graph. MCP external tools enabled in Admin;
  endpoint `https://mcp.atlassian.com/forge/<appId>` returns OAuth challenge
  unauthenticated. Still pending: Rovo Studio tool-listing check, judge
  Sharing-link string paste into Devpost. Native join remains the fallback.
  Details: `docs/spike-twg-read.md`.
- **Fixtures (labelled):** seeded DEMO content; `?shipcheckState=` demo states
  in the panel for rehearsal. Core signals are always computed from live
  Jira/Confluence data — fixtures only remove waiting/typing.
- **Onchain:** n/a (no chain in this product).

## Security and reliability

Permission-scoped reads (`asUser`), human-confirmed writes only, secrets in
KVS secret store (never returned to frontend/logged), strict epic-key and
selection validation, pagination/truncation surfaced honestly. Threat model,
scope justifications, dependency-audit waiver, and residual risks:
[`SECURITY.md`](SECURITY.md).

## Limitations and roadmap

- TWG has_child relation surfaces subtask children (story parent links are
  counted via the native Jira join); TWG is corroboration, never the sole path.
- Ownership signals use linked Done-work assignees (v1); richer people
  signals via TWG user/team data next.
- PR→issue linking is a labelled heuristic; approvals are never fabricated.
- Roadmap: Bitbucket-native PR signals, `app.rovo` metadata + Marketplace
  listing from submitted ticket, multi-epic rollups only if users demand them.
