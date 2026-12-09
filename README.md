# ShipCheck

**The release reviewer that tells you what's missing before you ship.**

> Skeleton — filled in during build (T19). See `docs/` and build tasks for details.

## Try it in 60 seconds

1. Install ShipCheck on your Jira site via the installation link (added at Gate 3).
2. Open an epic or release issue — the ShipCheck panel appears.
3. Review Blockers / Stale docs / Ownership, select gaps, create subtasks.

## Proof

- Installation link + App ID: added at Gate 3 (never in repo secrets).
- Teamwork Graph query `shipcheck_epic_signals`: see README Verification section (T19).
- Teamwork Graph connector writes open PRs as `external:pull-request` objects with `issueIdOrKeys` associations (`src/twg/connector.js`); verify in Rovo Search after Gate 3 login. Panel footer shows the persisted `queryKey` prefix when the graph read is active.

## Running

Prerequisites: Node.js 22.x (22.23.4+) or 24.x, npm. Atlassian Forge CLI is pinned as a devDependency (`@forge/cli`); on this machine bare `forge` resolves to Foundry, so always use `npx @forge/cli …` (or `npm exec -- forge …`).

```bash
npm install
npm run lint   # npx @forge/cli lint (manifest + source validation)
npm test       # vitest (domain/unit tests; --passWithNoTests until T05)

# Atlassian login (founder account — never commit the token):
#   Option A: npx @forge/cli login   (interactive, stores credentials locally)
#   Option B: export FORGE_EMAIL=… FORGE_API_TOKEN=…  (scoped token, see developer.atlassian.com)
npx @forge/cli deploy -e development
npx @forge/cli install --demo-site   # or: npx @forge/cli install (existing site)
npx @forge/cli tunnel                # local hot-reload + logs (Ctrl+C to stop)
```

Deploy targets: `development` for iteration, `production` for the judge sharing link (T09). See `docs/spike-*.md` for credential-blocked deploy notes.

### Judge / reviewer setup (draft — installation link added at Gate 3)

1. Open the ShipCheck installation link and install on a Jira site (site admin). Products: Jira (panel). Confluence access is used for linked-spec reads.
2. Approve the requested scopes when prompted: `read:jira-work`, `write:jira-work`, `read:confluence-content.all`, `storage:app` (plus Teamwork Graph read scopes if prompted).
3. Open any epic issue → **Apps** (grid icon) → **ShipCheck**. The panel checks the epic automatically.
4. Review Blockers / Stale docs / Ownership. Tap **Why?** for evidence. Select gaps → **Create subtasks** → confirm.
5. Optional: enable Rovo on the site to ask the ShipCheck Helper why an epic is risky; enable ShipCheck tools under Admin → Apps → Connected apps for MCP clients.

No GitHub token or external setup is required for the core flow.


