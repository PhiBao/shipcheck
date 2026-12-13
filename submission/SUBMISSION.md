# SUBMISSION.md — Codegeist 2026 (SUBMITTED 2026-12-13)

Submitted via Devpost MCP: https://devpost.com/software/shipcheck-c2p18w
(submission_id 1347805, submitted_at 2026-12-13T06:07:17-05:00).
Founder can recheck and edit fields on Devpost until the deadline.

Original draft notes follow for reference.

Deadline: Tue Dec 22, 2026, 12:00 PM Pacific. Fields mirror the live
Devpost form. NEEDS-FOUNDER means only the founder can answer or attest.
Nothing has been submitted yet. The signed installation link lives only
in the private Gate 3 payload outside this public repo.

## Project fields

- **Name:** ShipCheck
- **Tagline:** The release reviewer that tells you what's missing before you ship.
- **Video URL:** https://youtu.be/qTxSgdTeojo (public, 62s)
- **Devpost draft:** https://devpost.com/software/shipcheck-c2p18w (Draft, not submitted)
- **Built with:** Atlassian Forge, Jira, Confluence, Teamwork Graph, Rovo,
  MCP, TypeScript, React (UI Kit)
- **Links:** repo https://github.com/PhiBao/shipcheck ·
  privacy https://github.com/PhiBao/shipcheck/blob/main/PRIVACY.md ·
  terms https://github.com/PhiBao/shipcheck/blob/main/TERMS.md ·
  installation link: generated from Console Distribution (Sharing with
  anyone, Jira and Confluence selected) and held in the private payload ·
  docs: README, SECURITY.md

## Project description (Devpost description field)

ShipCheck is a release reviewer inside Jira. Open an epic and it lists what
still stands between that epic and shipping: blockers, stale linked docs,
and issues with no owner. Each item links to the evidence. You pick the
gaps that matter, confirm in the panel, and ShipCheck creates the
follow-up subtasks with an assignee you chose.

That loop ran live on a real demo epic during development. The panel
flagged a story with no QA work attached. One confirmed click created the
subtask under that story, and the next check came back clear.

The same three checks are available to ask out loud. The ShipCheck helper
in Rovo Chat reads them and answers with the evidence attached. It never
creates work on its own. Coding clients can call the same checks through
MCP tools.

ShipCheck also uses the Teamwork Graph in both directions. A persisted
query registered to this app runs from the panel on every uncached check.
The PR connector mirrors open pull requests into the graph; in testing it
ingested 30 pull requests and the repository itself in one pass. The
native Jira and Confluence join stays underneath, so the panel still
works where graph access is limited.

Scope stays deliberately small. Three signals, confirmed writes only, no
dashboard. Ownership suggestions come from the assignees of finished
sibling issues, and the reasons are shown next to each suggestion.

## Sharing / listing form values (paste-ready)

- **Company/Department:** ShipCheck
- **Customer support contact:** kiter0211@gmail.com
- **Privacy policy:** https://github.com/PhiBao/shipcheck/blob/main/PRIVACY.md
- **Terms of service:** https://github.com/PhiBao/shipcheck/blob/main/TERMS.md

## Custom questions (in form order)

1. **Submitter Type:** NEEDS-FOUNDER (Individual/Team/Organization)
2. **Submitter Country of Residence:** NEEDS-FOUNDER (verify eligibility.
   Brazil, Quebec, Russia and sanctioned jurisdictions are excluded.)
3. **Canada province (or "N/A"):** NEEDS-FOUNDER
4. **Organization Name (or "N/A"):** NEEDS-FOUNDER
5. **Start date:** 2026-12-09 (first commit d1ad6ab, project created in-window)
6. **New or existing?** New
7. **If existing, explain:** n/a (new). Forge manifest and modules from day one.
8. **Installation link:** generated in Console Distribution (Sharing with
   anyone, Jira and Confluence). Paste the link from the private Gate 3
   payload into this field only. It is not stored in this public repo.
9. **Testing instructions:** Install from the link on a Jira site (site
   admin). Approve the requested scopes, then open any epic and choose
   Apps, then ShipCheck. The panel checks the epic on open. Re-check
   forces a fresh pass. In Rovo Chat, select the ShipCheck Helper (Jira)
   agent and ask why the epic is risky. MCP tools are enabled for this
   app in Admin; the endpoint is
   https://mcp.atlassian.com/forge/405fbaf8-3c0b-4b30-9ead-0b525509383a
   after OAuth consent. No GitHub token is required. Connecting a
   repository is optional and only powers pull request signals. A seeded
   example is documented in docs/demo-fixtures.md.
10. **App ID:** `ari:cloud:ecosystem::app/405fbaf8-3c0b-4b30-9ead-0b525509383a`
11. **How project meets tech requirement:** ShipCheck is a Forge app. It
    installs as a Jira issue panel and reads epic children through Jira
    search, linked Confluence pages through the Confluence REST API, and
    pull requests from GitHub when a repository is connected. A persisted
    Teamwork Graph query registered to this app runs from the resolver
    and corroborates the children it finds. The connector writes open
    pull requests into the graph with issue key links. Rovo actions, a
    skill, and MCP tools expose the same three checks to chat and coding
    clients. Code map: src/resolvers/index.js, src/clients/, src/twg/,
    src/rovo/, manifest.yml.
12. **Category:** Apps for Software Teams
13. **Why this track:** Software teams carry the release risk ShipCheck
    checks. The panel sits where that risk is managed, on the epic
    itself, and turns gaps into assigned subtasks instead of another
    report to read.
14. **Bonus prize (single-select):** Best apps with Teamwork Graph integration
15. **Marketplace bonus URL:** blank (not entering that bonus)
16. **Forge experience:** Building with the UI Kit, resolver, and Rovo
    modules felt fast once signed in. The sharp edges were practical
    ones. Linting needs a login, newer CLIs need a newer Node than the
    machine had, and Teamwork Graph scopes fail silently when a type is
    not granted. The connector also needed the full object scope trio
    and several schema corrections before ingestion accepted objects.
    An offline manifest check with a scope dry run tied to the app would
    have saved real time.
17. **AI tools leveraged:** An AI coding agent (OpenCode) helped with the
    spec, implementation, tests, and documentation under my direction.
    The app itself makes no direct LLM API calls. Rovo provides the
    agent answers at runtime.
18. **Skills gained:** NEEDS-FOUNDER (suggest "A lot")
19. **Likely to use Forge again:** NEEDS-FOUNDER (suggest "Very likely")
20. **Age majority / eligible jurisdiction / not employee:** NEEDS-FOUNDER
    attestations (checkboxes). The agent cannot attest.

## Partner write-up (Teamwork Graph, declared)

ShipCheck reads the graph through a persisted query registered to this app
(shipcheck-epic-children, key 017c81cb-47b2-428d-aa84-def07084d49c). The
resolver runs it on uncached checks using the epic ARI from the request
context, and the panel footer shows the key prefix with the child count
returned. The connector writes open pull requests as
atlassian:pull-request objects linked to issue keys, with the repository
entity ingested in the same batch. In testing, one sync accepted 31
objects (the repository and 30 pull requests). The native Jira and
Confluence join stays primary because the graph child relation surfaces
subtasks more reliably than story parent links, so graph access never
blocks the panel.

DX feedback: scopes fail silently on reads and as a plain 401 ("scope
does not match") on writes. Registration validation in the Query Builder
was useful once the correct property (ari, not key) was known. MCP tools
are also enabled in Admin as a supporting stack.
