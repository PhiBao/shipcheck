// shipcheck_epic_signals — REGISTERED persisted Cypher query.
// Registered 2026-12-12 via Query Builder for app
// ari:cloud:ecosystem::app/405fbaf8-3c0b-4b30-9ead-0b525509383a
// Name: shipcheck-epic-children · queryKey: 017c81cb-47b2-428d-aa84-def07084d49c
// Param: $epicAri (ARI, required) — e.g. ari:cloud:jira:<cloudId>:issue/<numericId>
// Validated live: MSD-4 epic returned children incl. MSD-6/MSD-19/MSD-20.
// Note: `key` is NOT a Cypher property (semantic error); filter by {ari}
// or traverse from the epic node. Execution: src/twg/spike-read.js.

MATCH (epic:JiraWorkItem {ari: $epicAri})-[:jira_work_item_has_child_jira_work_item]->(child:JiraWorkItem) RETURN collect(distinct child) AS children
