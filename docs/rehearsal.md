# Rehearsal — ShipCheck judging flow (4:00 plan)

Event format (Fact): async video review, <5 min public YouTube showing the
working app; no live finalist demo published. This is a demo *plan* — video
production is a founder decision after the build (surface at Gate 3).

## Timed beats

| Time | Beat | On screen |
|---|---|---|
| 0:00–0:10 | Identity | "ShipCheck tells you what's missing before you ship" over seeded DEMO-42 panel |
| 0:10–1:30 | Working by 90s | Open epic → 3 sections → Why? evidence → select 2 gaps → Create → Confirm → real subtask keys |
| 1:30–2:30 | Surprise + proof part 1 | Stale-spec badge ("shipped since edit") → MCP call from IDE returns same blockers |
| 2:30–3:20 | Proof part 2 | TWG query key in footer · connector PR object in Rovo Search · agent cited answer |
| 3:20–4:00 | Payoff | Copy ship report → release notes; who it's for + why it matters; install link |

## Reliable path (failure → control)

| Failure | Control |
|---|---|
| Rovo answer varies/hallucinates | Panel is the anchor (deterministic); agent only explains with citations; never auto-writes |
| Jira/Confluence slow (>25s) | Resolver paginates + 10-min cache; partial results labelled "truncated" with Re-check |
| Judge site without Rovo/MCP | Panel core unaffected; agent/MCP degrade with guidance |
| No GitHub token | Native RemoteLink fallback; PR section shows connect hint |
| TWG scopes missing (silent empty) | Native join still works; footer shows no query key until spike passes |
| Wifi/site hiccup filming | Seeded DEMO-42 + Re-check; demo states `?shipcheckState=fixture` for screenshots only (labelled) |

## Dry-run status

- **Simulated (done, 2026-12-09):** panel states via `?shipcheckState=`
  (loading/empty/error/noperm/fixture), domain/resolver/action/connector/
  abuse tests green (31), JSX parse-checked.
- **Live (NEEDS-FOUNDER login):** fresh-site install → seeded DEMO-42 →
  timed 4:00 run with working-by-90s check → record founder-decided video.
  Checklist: [ ] deploy prod + sharing link [ ] fresh incognito install
  [ ] seed DEMO-42 [ ] subtasks create [ ] agent cites [ ] MCP lists 3 tools
  [ ] TWG spike PASS/FAIL recorded [ ] timing ≤4:00.
