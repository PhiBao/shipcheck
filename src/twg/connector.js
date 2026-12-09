// T04 spike: Teamwork Graph connector write path (PR mirror).
// Patterns: https://developer.atlassian.com/platform/forge/build-a-teamwork-graph-connector/
//   graph.setObjects({ objects, connectionId }), associations issueIdOrKeys.
// External PR object type string is VERIFY-ON-LOGIN (Query Builder / connector
// reference): 'external:pull-request' per scopes research. Core panel never
// depends on this path (T06 native RemoteLink fallback).
import { graph } from '@forge/teamwork-graph';

export const PR_OBJECT_TYPE = 'external:pull-request';

// Pure transform (unit-testable; reused by T12 upsert).
export function transformPullRequest(pr, nowIso) {
  const now = nowIso || new Date().toISOString();
  return {
    schemaVersion: '1.0',
    id: String(pr.id),
    updateSequenceNumber: 1,
    displayName: pr.title || `Pull request ${pr.id}`,
    url: pr.url,
    createdAt: pr.createdAt || now,
    lastUpdatedAt: pr.updatedAt || now,
    permissions: [
      {
        accessControls: [
          {
            principals: [{ type: 'EVERYONE' }],
          },
        ],
      },
    ],
    ...(pr.issueKey
      ? {
          associations: {
            set: [
              {
                associationType: 'issueIdOrKeys',
                values: [pr.issueKey],
              },
            ],
          },
        }
      : {}),
    // VERIFY-ON-LOGIN: type-specific subobject fields for external PRs.
    [PR_OBJECT_TYPE]: {
      number: pr.number,
      state: pr.state || 'open',
      author: pr.author || 'unknown',
    },
  };
}

export async function upsertPullRequests(prs, connectionId) {
  if (!Array.isArray(prs) || prs.length === 0) {
    return { success: false, error: 'upsertPullRequests: no PRs to ingest' };
  }
  const objects = prs.slice(0, 100).map((pr) => transformPullRequest(pr));
  return graph.setObjects({ objects, connectionId });
}

// graph:connector datasource handlers (manifest functions).
// Keep read-only, idempotent, inexpensive (tutorial guidance).
export async function validateConnection(request) {
  const props = (request && request.configProperties) || {};
  if (!props.repositoryUrl || typeof props.repositoryUrl !== 'string') {
    return {
      success: false,
      message: 'repositoryUrl is required to validate the ShipCheck PR mirror connection.',
    };
  }
  return { success: true };
}

export async function onConnectionChange(request) {
  const action = request && request.action;
  console.log(`ShipCheck connector connection change: ${action}`);
  return { success: true, message: `Connection ${action} handled.` };
}
