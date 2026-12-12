# ShipCheck Privacy Policy

Effective: 2026-12-12 · Applies to the ShipCheck Forge app for Jira/Confluence.

## What ShipCheck processes

When you use ShipCheck on an Atlassian site, the app processes, on your
behalf and under your Atlassian permissions:

- **Jira data:** epic/issue keys, summaries, issue types, statuses,
  assignees, created/updated/resolution dates, linked remote-link URLs,
  and subtask summaries — read to compute release-readiness signals.
- **Confluence data:** titles, URLs, and last-edited versions of pages
  linked from those issues, used only to detect stale documentation.
- **Optional GitHub data (only if you connect a repository):** open pull
  request numbers, titles, URLs, state, requested reviewers, and dates.
  Your GitHub token, if supplied, is stored in Atlassian Forge's encrypted
  secret store for that installation only. It is never shown in the app
  after saving and never logged by ShipCheck.

## Storage

ShipCheck stores, per Atlassian installation in Forge Key-Value Store:
a 10-minute readiness cache, a capped history of checks (last 20), the
optional repository URL, and the optional GitHub token secret above.
No other database is used. No analytics, advertising, or tracking pixels.

## Sharing and subprocessors

We do not sell personal data and do not share it for marketing. Data is
processed by Atlassian (Forge, Jira, Confluence, Teamwork Graph, Rovo)
as the platform hosting this app. ShipCheck does not send your Jira or
Confluence content to any other third party. GitHub API calls occur only
for installations that connect a repository.

## Writes you control

ShipCheck creates follow-up subtasks only after your explicit confirmation
in the panel. Agent and MCP tools are read-only.

## Retention and deletion

Cached checks expire automatically (10 minutes). History remains until
overwritten or the app is uninstalled from the site. To request access,
correction, or deletion of installation data, contact us at the support
email below; uninstalling the app from your site removes our access.

## Contact

Support: kiter0211@gmail.com

Changes: material changes will be posted at this URL with a new effective date.
