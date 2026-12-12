# T04 spike — connector write + agent + MCP surfaces

**Result: BLOCKED (not PASS/FAIL per surface) — needs founder Atlassian login.** Same auth blocker as T03 (`Not logged in` on deploy). Code/manifest below follow the official tutorials; founder verifies each surface after login (steps per surface).

| Surface | Code/manifest | Verify after login |
|---|---|---|
| TWG write (`setObjects`) | `src/twg/connector.js` (`transformPullRequest`, `upsertPullRequests`), `graph:connector` module | `graph.setObjects` 1 ExternalPullRequest with `issueIdOrKeys`; object appears in Rovo Search. Confirm objectType string `atlassian:pull-request` in Query Builder first. |
| Rovo agent | `rovo:agent` `shipcheck-agent` (prompt in `src/rovo/prompt.md`) | Enable agent in Rovo Chat; ask "Why is EPIC-X risky?" — T10 wires real checks (T04 handler is spike-labeled). |
| Skill + action | `rovo:skill` `shipcheck-release-check`, `action` `blockers-for-epic` → `src/rovo/actions.js` | Skill selects on release-readiness prompts; action returns spike message pre-T10. |
| MCP | `rovo:mcp` `shipcheck-mcp` (tools: `blockers-for-epic`) | Rovo Studio Connected apps lists tool; external clients via `https://mcp.atlassian.com/forge/<appId>` after admin enables tools (Connected apps). |

## Deviations from TASKS.md file list (docs win)

- Skill lives at `src/rovo/skills/shipcheck-release-check/SKILL.md` (not `src/rovo/skill/SKILL.md`): frontmatter `name` must match directory basename ([Rovo Skill docs](https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-skill/)).
- Added `docs/spike-surfaces.md` (this file) — T04 Done requires a spike doc listing surfaces.
- `app.rovo` metadata deferred: required for `rovo:skill` deploys from Jan 5, 2027; exact schema to confirm at login lint (TODO in `manifest.yml`).

## Fallbacks (already designed)

- No Rovo on judge site → agent card hidden, panel unaffected.
- PR ingest fails/no token → native RemoteLink path (T06/T12).
- MCP disabled → panel unaffected; TWG declared bonus decided at Gate 3 after T03 spike.
