# ShipCheck — Security review (T16)

Scope: Forge app code in this repo (panel, resolvers, domain, clients,
connector, Rovo actions, MCP wiring). Review date: 2026-12-09 (build).
Live penetration testing requires the founder's Atlassian login (Gate 3).

## Permission model

- All Jira/Confluence reads use `api.asUser()` — scoped to the calling
  user's permissions. No app-user elevation, no shared credentials.
- Writes: only `createFollowups` creates Jira subtasks, only after
  explicit human confirmation in the panel (two-step Confirm). Agent/MCP
  tools are read-only (`GET` actions); they cannot create or assign.
- Assignees are editable text in the panel and never auto-assigned
  silently; suggestions show reasons + confidence.

## Scopes (manifest.yml, justified per scope)

| Scope | Why |
|---|---|
| `read:jira-work` | Epic/children search, issue reads, remote links |
| `write:jira-work` | Creating confirmed follow-up subtasks only |
| `read:confluence-content.all` | Reading linked spec pages (title/version) for staleness |
| `storage:app` | KVS cache/history (`@forge/kvs`) |
| `read:graph:issue:jira`, `read:graph:page:confluence`, `read:graph:user:atlassian` | Teamwork Graph persisted-query reads (types traversed) |
| `write:object:jira`, `read:object:jira` | Connector `setObjects`/`getObjectByExternalId` (PR mirror) |

Egress: `https://api.github.com` only, and only when a site admin/user
connects a repository. Core flow makes no external calls (Runs-pure default).

## Secrets

- GitHub token: user-supplied in panel config, stored with
  `kvs.setSecret` (encrypted secret store), never returned to the
  frontend (`getRepoConfig` returns `hasToken` boolean only), never
  logged, never committed. `.env` is gitignored; `.env.example` has
  names only. Forge CLI credentials (`FORGE_EMAIL`/`FORGE_API_TOKEN`)
  live only in the founder's environment/CLI keychain.
- Repository URL validation: fixed `api.github.com` host, strict
  `owner/repo` segment allowlist (rejects traversal — see
  `parseRepositoryUrl` tests).

## Input validation & abuse cases (tested)

- Epic keys: strict `^[A-Z][A-Z0-9_]*-\\d+$` (normalized) in domain +
  resolver + actions; malformed keys return structured errors, no throws
  to UI (`tests/abuse.test.js`, `tests/followups.test.js`).
- Follow-ups: kind whitelist, ≤20 per call, summary ≤200 chars;
  invalid batches create nothing. Partial failures reported per item.
- Pagination caps (50/page, ≤4 pages, ≤50 remote-link fetches) bound
  25s/5MB invocation limits; truncation is surfaced, not hidden.
- PR→issue linking is a labelled heuristic (key regex in PR
  title/body/branch); approval is never fabricated (open = pending).
- Ownership suggestions carry reasons/confidence; human confirms.

## Failure handling

Permission (401/403) vs fetch failures are distinguished (`NEEDS_SCOPE`
vs `FETCH_FAILED`) with admin guidance; TWG missing-scope silent-empty
degrades to the native Jira/Confluence join with `queryKey: null`.
No stack traces or tokens are returned to the frontend.

## Dependency audit (2026-12-09, `npm audit --omit=dev`)

**Waiver documented:** 10 vulnerabilities (2 moderate, 8 high) remain in
Atlassian transitive deps (`@forge/react` → `@atlaskit/adf-schema`,
`editor-prosemirror`, `@forge/bridge`) at latest published versions
(`@forge/react@12.6.1` etc.; `npm audit fix` made no change). ShipCheck
renders only plain UI Kit text/links (no ADF editor paths fed by user
input). Action: re-run audit at Gate 3; upgrade only within
Forge-supported ranges. Do not force-break runtime compat for audit optics.

Licences (direct prod deps): `@forge/api`, `@forge/bridge`,
`@forge/react`, `@forge/resolver`, `@forge/kvs` — "SEE LICENSE IN
LICENSE.txt" (Atlassian SDK terms); `@forge/teamwork-graph` —
UNLICENSED npm metadata (Atlassian platform SDK under Developer Terms).
All used as Forge platform SDKs; no copyleft direct dependencies found.

## Residual risks

- Per-site GitHub token custody is the site admin's responsibility
  (revoke/rotate in GitHub; ShipCheck Remove deletes the secret).
- Heuristic PR linking can mislink; mitigated by visible evidence +
  human-confirmed writes.
- People-signal suggestions may be wrong; mitigated by reasons,
  confidence caps (≤0.95), and editable assignee.
