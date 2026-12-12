# CHECKLIST.md — Gate 3 rule/artifact audit (2026-12-09)

Evidence key: PASS (verified) · FAIL (known gap) · NEEDS-ME (founder action).
Commands run this session: `npm test` (31 pass), esbuild JSX parse OK,
manifest YAML OK, `forge lint` → `Not logged in…` (see KNOWN-ISSUES).

## Event rules (Phase 1, https://codegeist2026.devpost.com/rules)

| Rule | Status | Evidence |
|---|---|---|
| Forge app + ≥1 product (Jira/Confluence/TWG/Rovo) | PASS (code) | `manifest.yml` jira:issuePanel l.2, rovo:agent l.10, graph:connector l.85 |
| New or rebuilt on Forge in-window + manifest + ≥1 module | PASS (local) | git log 23 commits from 2026-12-09 (`2bdf7f8`…), manifest + modules |
| Installable via installation link as shown in video | PARTIAL→NEEDS-ME | Prod v2.0.0 deployed + installed on demo site (2026-12-12); judge Sharing link pending (Console Distribution, founder) + video pending |
| Video <5m public YouTube showing working app | FAIL→NEEDS-ME | Mandatory; founder decides/records post-review (AGENTS §23). No script assets made |
| Category + bonus declaration (1 grand + 1 bonus max) | PASS design / NEEDS-ME confirm | Software Teams + TWG declared in SUBMISSION.md; confirm spike PASS or fall back to MCP |
| App ID + setup instructions in form | PASS | ARI `405fbaf8-…` in SUBMISSION #10; instructions in #8–9 + README Running |
| English, original work, no sponsor-funded prior work | PASS | New codebase; AI use disclosed (README Provenance) |
| Eligibility attestations (age/jurisdiction/employee) | NEEDS-ME | Founder-only checkboxes; verify country (Quebec/Brazil excluded) |
| AI-tools + Forge-experience fields | PASS draft | SUBMISSION.md #16–17 (founder edits tone) |
| Secrets never committed/printed | PASS | `.env` untracked (`git ls-files` clean); `.env.example` names only; history has var names/ellipses only |

## Submission artifacts (AGENTS.md §23)

| Artifact | Status | Evidence |
|---|---|---|
| Live deployment without local setup | PARTIAL→NEEDS-ME | Prod deployed v3.3.0 + demo-site installs verified; Sharing enabled by founder (2026-12-12) — copy link string into Devpost from Console Distribution |
| Public repo + README §12 + .env.example | PASS | https://github.com/PhiBao/shipcheck (PUBLIC, pushed 2026-12-12); README full; `.env` ignored/untracked |
| Proof links (install, query, objects, MCP) | PASS-PARTIAL | TWG persisted query executes in panel (key 017c81cb-…, MSD-4 children); connector accepted=31 live; MCP tools enabled + endpoint OAuth-verified; Studio listing + Sharing-link string paste pending |
| Sponsor write-ups + DX feedback | PASS draft | SUBMISSION.md partner section + field #16 |
| Diagrams answering a question | PASS | docs/architecture.png, docs/twg-join.png (sources in docs/diagrams/) |
| Favicon/identity | PASS | assets/mark.svg, assets/favicon.svg |
| Judge Q&A (§23 six) | PASS draft | QA.md |
| Logged-out access check | PARTIAL | curl 200 (2026-12-12): repo, PRIVACY.md, TERMS.md, devpost rules, Atlassian docs; install/video links pending → re-check at submission |

## Final verify (T24 + live E2E 2026-12-12)

`npm test` 36 passed · `forge lint` clean (CLI 16.1) · deployed v2.7.0
dev+prod · installed on demo site · browser E2E passed (panel signals,
evidence drawer, confirmed subtask creation MSD-19/MSD-20, re-check clears,
copy-report fallback, repo validation, Rovo agent cited answer;
`docs/verification-msd4-clear.png`). Submission is **not ready to send**
until NEEDS-ME items clear (judge Sharing link/video/attestations/public
repo; TWG registration or MCP-bonus decision).
