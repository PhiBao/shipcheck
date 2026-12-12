// T03 spike harness: Teamwork Graph read connectivity + persisted query call.
//
// Runs only inside the Forge runtime (needs login + installed app).
// GraphQL/customQuery shapes follow:
// https://developer.atlassian.com/platform/forge/call-the-teamwork-graph-api/
import api from '@forge/api';

// Registered 2026-12-12 via Query Builder for app shipcheck
// (name: shipcheck-epic-children, param $epicAri ARI). Propagation ~1 min.
export const SHIPCHECK_QUERY_KEY = '017c81cb-47b2-428d-aa84-def07084d49c';

const CUSTOM_QUERY_GRAPHQL = `
query shipcheck_epic_signals($queryKey: String!, $queryParams: CypherRequestParams) {
  customQuery(queryKey: $queryKey, queryParams: $queryParams, first: 25) {
    edges {
      node {
        columns {
          key
          value {
            __typename
            ... on CypherQueryResultListNode {
              nodes {
                id
                data {
                  __typename
                  ... on JiraWorkItem {
                    id
                    key
                    summary
                    webUrl
                  }
                }
              }
            }
          }
        }
      }
    }
  }
}
`;

// Step 1 (connectivity): echo query proves scopes/auth wiring.
export async function spikeEcho() {
  const response = await api.asUser().requestTeamworkGraph(`
    query {
      echo(myString: "Hello World!")
    }
  `);
  return response.json();
}

// Step 2 (persisted query): epic ARI in, raw customQuery result out.
// Caller (resolver) merges this with native Jira/Confluence reads and
// degrades gracefully if scopes are missing (empty result, no error).
export async function spikeEpicSignals(epicAri) {
  if (!epicAri || typeof epicAri !== 'string') {
    throw new Error('spikeEpicSignals: epicAri is required');
  }
  const response = await api.asUser().requestTeamworkGraph(CUSTOM_QUERY_GRAPHQL, {
    queryKey: SHIPCHECK_QUERY_KEY,
    queryParams: { epicAri },
  });
  return response.json();
}

// Pure: child issue keys from a customQuery list-column result.
export function extractTwgChildKeys(json) {
  const edges = (json && json.data && json.data.customQuery && json.data.customQuery.edges) || [];
  const keys = new Set();
  for (const edge of edges) {
    for (const col of (edge && edge.node && edge.node.columns) || []) {
      if (!col || col.key !== 'children') continue;
      for (const n of (col.value && col.value.nodes) || []) {
        const k = n && n.data && n.data.key;
        if (k) keys.add(k);
      }
    }
  }
  return [...keys];
}
