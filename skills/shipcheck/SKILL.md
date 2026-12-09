---
name: shipcheck
description: Check Jira epic release readiness (blockers, stale docs, ownership) from your AI coding client via ShipCheck MCP tools when you ask if an epic is ready to ship.
compatibility: Requires ShipCheck installed on a Jira site with tools enabled under Admin Connected apps, and MCP OAuth consent.
metadata:
  project: shipcheck
  mcp-server: shipcheck-mcp
---

# ShipCheck (repo skill for third-party MCP clients)

Install instructions for MCP clients (Claude Code, Cursor, etc.):

1. Get the endpoint: copy the UUID portion of `app.id` in `manifest.yml`
   (`ari:cloud:ecosystem::app/<uuid>`) and build
   `https://mcp.atlassian.com/forge/<uuid>` (see `mcpEndpoint()` in
   `src/mcp/tools.js`).
2. Ask a site admin to enable the ShipCheck tools: Atlassian Admin →
   Apps → Sites → your site → Connected apps → ShipCheck → Tools on.
3. Add the remote server, for example:
   `claude mcp add --transport http shipcheck https://mcp.atlassian.com/forge/<uuid>`
   then complete OAuth consent (`/mcp` in Claude Code).

## Tools

All tools are read-only and permission-scoped to the signed-in user.
Each takes `epicKey` (string, required, e.g. `PROJ-123`):

- `blockersForEpic` — unreviewed PRs, ownerless bugs, missing QA.
- `staleDocsForEpic` — linked Confluence docs stale since issues shipped.
- `ownerSuggestions` — suggested owners for ownerless bugs.

## Usage

Ask naturally: "Is PROJ-42 ready to ship?", "Which specs are stale for
PROJ-42?", "Who should own the open bugs in PROJ-42?". Cite issue keys
and links exactly as returned. Creating subtasks happens only in the
ShipCheck Jira panel after human confirmation — these tools never write.

Troubleshooting: missing key → ask once, then retry. Permission errors →
an admin must approve scopes / enable tools in Connected apps; relay
that, don't loop. Empty sections mean "no findings", not failure.
