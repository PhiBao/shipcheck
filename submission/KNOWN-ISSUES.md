# KNOWN-ISSUES.md — Gate 3 disclosures (what is blocked/weaker, and where README says so)

## Founder blockers (must clear before submitting)

1. **Atlassian login absent on this machine.** No credentials file;
   `FORGE_EMAIL`/`FORGE_API_TOKEN` unset. Exact error on lint/deploy:
   `Not logged in. If a local keychain is available, run forge login,
   otherwise set environment variables before trying again.`
   Impact: no production deploy, sharing/install link, App ID, TWG spike
   registration, agent/MCP live proof, or live rehearsal yet.
   Unblock (~15 min, founder account): create scoped Forge API token →
   `export FORGE_EMAIL=… FORGE_API_TOKEN=…` (or `npx @forge/cli login`) →
   `npx @forge/cli deploy -e production` → Console Sharing (Jira+Confluence)
   → fresh-site incognito E2E per `docs/rehearsal.md` checklist.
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
