// shipcheck_epic_signals — DRAFT persisted Cypher query text.
//
// STATUS: spike draft (T03). Validate + register in the Teamwork Graph
// Query Builder (https://teamwork-graph.atlassian.com/query-builder)
// AFTER founder `forge login`. Raw cypherQuery is unavailable to new
// apps — this text must be saved as a persisted query and the returned
// queryKey stored in app config (see src/twg/spike-read.js).
// Source pattern: https://developer.atlassian.com/platform/forge/call-the-teamwork-graph-api/
//
// Param: $id = epic JiraWorkItem ARI (format per Object types docs).
// Intent: epic -> child work items -> linked docs/PRs + assignees.
// Relationship names below are CANDIDATES to confirm in Query Builder
// autocomplete/schema browser — do not treat as verified.

MATCH (epic:JiraWorkItem {ari: $id})
RETURN collect(distinct epic) AS epic

// TODO(validate after login): replace/extend with traversals, e.g.
// MATCH (epic:JiraWorkItem {ari: $id})<-[:jira_issue_parent_of]-(child:JiraWorkItem)
// OPTIONAL MATCH ... linked Confluence pages / remote links / PRs ...
// RETURN collect(distinct child) AS children, collect(distinct page) AS pages
