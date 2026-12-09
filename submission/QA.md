# QA.md — Judge Q&A (draft, updated to what was actually built)

## What is it, in one sentence, and who is it for, specifically?
ShipCheck is the release reviewer that tells you what's missing before you
ship — for a Jira tech lead/release captain prepping a release epic who
needs blockers, stale specs, and owners in one evidence-linked view.

## What did you build during the hackathon, and what did you reuse?
Built in-window (23 commits, 2026-12-09, T01–T24): Jira issue panel,
resolver orchestration with caching/history, domain signal logic,
Jira/Confluence clients, Rovo agent + skill + 3 actions, MCP server +
repo skill, Teamwork Graph connector (PR mirror) + persisted-query spike,
GitHub PR ingest (optional token), tests (31), diagrams, README/security.
Reused: Atlassian platform SDKs/Design System and documented APIs as
providers (no prior project code, no starter business logic). AI coding
agent assistance disclosed in README Provenance + submission field.

## How does it use each sponsor, and why is that integration necessary?
Forge hosts everything and makes judge installation one link. Jira is the
surface and write-back target; Confluence supplies spec freshness. Teamwork
Graph supplies the cross-system join (connector writes + persisted query) —
without it there is no staleness/ownership proof. Rovo makes checks
askable with citations; MCP makes them callable from coding clients.
Each integration does a job the others cannot (map: README sponsor table).

## What breaks first at scale, or what is the biggest known weakness?
TWG query fan-out and Jira pagination on 200+ issue epics against the 25s
Forge limit — mitigated by paging caps, 10-min cache, and honest
truncation flags. Biggest product weakness: ownership suggestions are a
v1 heuristic (Done-sibling assignees) and PR→issue linking is regex-based;
both show evidence and require human confirmation. Live TWG/agent/MCP
verification is still pending founder login (spike harness + fallbacks ready).

## Why you?
Agent-led Forge execution with no hosting footprint: we could ship a
Jira-native, free-tier, installable product in-window and keep building it
on the Marketplace after. (Founder: add personal domain/user-access line.)

## What happens after the hackathon?
Harden on live sites (validate TWG query/object types, `forge lint` scope
fixes), submit Marketplace listing from the ticket copy, add Bitbucket-native
PR signals and richer people signals if teams ask. Core wedge (release join)
stays the product; analytics only on demand.
