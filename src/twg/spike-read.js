// T03 spike harness: Teamwork Graph read connectivity + persisted query call.
//
// Runs only inside the Forge runtime (needs login + installed app).
// GraphQL/customQuery shapes follow:
// https://developer.atlassian.com/platform/forge/call-the-teamwork-graph-api/
import api from '@forge/api';

// Replace with the key returned when src/twg/query.cql is registered as a
// persisted query in the Query Builder (founder step, after login).
const SHIPCHECK_QUERY_KEY = 'REPLACE_WITH_SAVED_QUERY_KEY';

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
// Caller (T06 resolver) merges this with native Jira/Confluence reads and
// degrades gracefully if scopes are missing (empty result, no error).
export async function spikeEpicSignals(epicAri) {
  if (!epicAri || typeof epicAri !== 'string') {
    throw new Error('spikeEpicSignals: epicAri is required');
  }
  if (SHIPCHECK_QUERY_KEY === 'REPLACE_WITH_SAVED_QUERY_KEY') {
    throw new Error(
      'spikeEpicSignals: persisted query not registered yet — save src/twg/query.cql in Query Builder and set SHIPCHECK_QUERY_KEY'
    );
  }
  const response = await api.asUser().requestTeamworkGraph(CUSTOM_QUERY_GRAPHQL, {
    queryKey: SHIPCHECK_QUERY_KEY,
    queryParams: { id: epicAri },
  });
  return response.json();
}
