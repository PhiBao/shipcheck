// Teamwork Graph connector + GitHub PR ingest (optional, per-site token).
// Patterns: https://developer.atlassian.com/platform/forge/build-a-teamwork-graph-connector/
//   graph.setObjects({ objects, connectionId }), associations issueIdOrKeys.
// External PR object type string is VERIFY-ON-LOGIN (Query Builder / connector
// reference): 'atlassian:pull-request' (lint-verified 2026-12-12). Core panel never
// depends on this path (native fallback in resolver when unconfigured).
import { graph } from '@forge/teamwork-graph';
import { fetch as forgeFetch } from '@forge/api';
import { kvs } from '@forge/kvs';

export const PR_OBJECT_TYPE = 'atlassian:pull-request';
const ISSUE_KEY_RE = /\b([A-Z][A-Z0-9]+-\d+)\b/;

export function parseRepositoryUrl(url) {
  const m = String(url || '')
    .trim()
    .match(/^https:\/\/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?\/?$/);
  if (!m) {
    throw new Error('parseRepositoryUrl: expected https://github.com/<owner>/<repo>');
  }
  const owner = m[1];
  const repo = m[2].replace(/\.git$/, '');
  if (owner.startsWith('.') || repo.startsWith('.') || owner === '..' || repo === '..') {
    throw new Error('parseRepositoryUrl: expected https://github.com/<owner>/<repo>');
  }
  return { owner, repo };
}

function extractIssueKey(...texts) {
  for (const t of texts) {
    const m = String(t || '').match(ISSUE_KEY_RE);
    if (m) return m[1];
  }
  return null;
}

// GitHub pulls-API item -> domain PR input + connector fields.
// reviewStatus starts as 'pending' when draft/reviewers requested (the
// pulls list has no verdict); fetchOpenPrs upgrades aged PRs with the real
// reviews verdict. Approval is never fabricated.
export function mapPullRequest(raw, repositoryFullName) {
  const reviewers = Array.isArray(raw.requested_reviewers) ? raw.requested_reviewers.map((u) => u.login) : [];
  return {
    id: String(raw.id),
    number: raw.number,
    title: raw.title || '',
    url: raw.html_url,
    state: 'open',
    draft: Boolean(raw.draft),
    repository: repositoryFullName || null,
    sourceBranch: (raw.head && raw.head.ref) || 'unknown-branch',
    sourceBranchUrl: raw.head && raw.head.repo ? raw.head.repo.html_url : undefined,
    destinationBranch: (raw.base && raw.base.ref) || 'main',
    destinationBranchUrl: raw.base && raw.base.repo ? raw.base.repo.html_url : undefined,
    reviewStatus: raw.draft || reviewers.length > 0 ? 'pending' : undefined,
    requestedReviewers: reviewers,
    issueKey:
      extractIssueKey(raw.title) || extractIssueKey(raw.body) || extractIssueKey(raw.head && raw.head.ref),
    author: (raw.user && raw.user.login) || 'unknown',
    createdAt: raw.created_at,
    updatedAt: raw.updated_at,
  };
}

export async function fetchOpenPrs({ repositoryUrl, token, fetchImpl, nowMs } = {}) {
  const { owner, repo } = parseRepositoryUrl(repositoryUrl);
  const doFetch = fetchImpl || forgeFetch;
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'ShipCheck' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await doFetch(`https://api.github.com/repos/${owner}/${repo}/pulls?state=open&per_page=30`, { headers });
  if (!res.ok) {
    throw new Error(`GitHub pulls request failed (${res.status})`);
  }
  const data = await res.json();
  if (!Array.isArray(data)) throw new Error('GitHub pulls request: unexpected response shape');
  const prs = data.map((raw) => mapPullRequest(raw, `${owner}/${repo}`));
  // Real approval verdicts for aged blocker candidates only (cap 10 calls).
  const now = nowMs || Date.now();
  const aged = prs.filter((pr) => {
    const t = Date.parse(pr.updatedAt || '');
    return !Number.isNaN(t) && now - t >= 48 * 3600000;
  });
  for (const pr of aged.slice(0, 10)) {
    try {
      const rres = await doFetch(`https://api.github.com/repos/${owner}/${repo}/pulls/${pr.number}/reviews?per_page=100`, { headers });
      if (!rres.ok) continue;
      const reviews = await rres.json();
      if (!Array.isArray(reviews)) continue;
      if (reviews.some((r) => r.state === 'APPROVED')) pr.reviewStatus = 'approved';
      else if (reviews.some((r) => r.state === 'CHANGES_REQUESTED')) pr.reviewStatus = 'changes_requested';
    } catch (e) {
      // Keep pending/undefined verdict on failure; never fabricate approval.
    }
  }
  return prs;
}

// Pure transform (adopted by T04 spike; reused here).
// Shape follows SDK PullRequestObject (@forge/teamwork-graph types):
// containerKey atlassian:repository, author UserReference {externalId},
// reviewers Reviewer[], required displayId/sourceBranch/destinationBranch.
export function transformPullRequest(pr, nowIso) {
  const now = nowIso || new Date().toISOString();
  const updatedMs = Date.parse(pr.updatedAt || '');
  const seq = Number.isNaN(updatedMs) ? 1 : Math.floor(updatedMs / 1000);
  const status = pr.draft ? 'draft' : pr.state === 'merged' ? 'merged' : pr.state === 'closed' ? 'declined' : 'open';
  return {
    schemaVersion: '1.0',
    id: String(pr.id),
    updateSequenceNumber: seq,
    displayName: pr.title || `Pull request ${pr.id}`,
    url: pr.url,
    createdAt: pr.createdAt || now,
    lastUpdatedAt: pr.updatedAt || now,
    containerKey: {
      type: 'atlassian:repository',
      value: { repositoryId: pr.repository || 'unknown-repository' },
    },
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
            lastUpdatedAt: pr.updatedAt || now,
            set: [
              {
                associationType: 'issueIdOrKeys',
                values: [pr.issueKey],
              },
            ],
          },
        }
      : {}),
    [PR_OBJECT_TYPE]: {
      title: pr.title || undefined,
      displayId: String(pr.number),
      status,
      author: pr.author ? { externalId: pr.author } : undefined,
      sourceBranch: pr.sourceBranch || 'unknown-branch',
      sourceBranchUrl: pr.sourceBranchUrl || undefined,
      destinationBranch: pr.destinationBranch || 'main',
      destinationBranchUrl: pr.destinationBranchUrl || undefined,
      reviewers: (pr.requestedReviewers || []).map((login) => ({
        externalId: login,
        approvalStatus: pr.reviewStatus === 'approved' ? 'approved' : 'unapproved',
      })),
    },
  };
}

// Repository entity must be ingested in the same bulk request as its PRs
// (server rejects PRs whose containerKey repository is missing).
export function transformRepository(fullName, nowIso) {
  const now = nowIso || new Date().toISOString();
  const name = String(fullName || 'unknown-repository').split('/').pop() || 'unknown-repository';
  return {
    schemaVersion: '1.0',
    id: fullName || 'unknown-repository',
    updateSequenceNumber: 1,
    displayName: fullName || 'unknown-repository',
    url: `https://github.com/${fullName || 'unknown'}`,
    createdAt: now,
    lastUpdatedAt: now,
    permissions: [
      {
        accessControls: [
          {
            principals: [{ type: 'EVERYONE' }],
          },
        ],
      },
    ],
    'atlassian:repository': { name },
  };
}

export async function upsertPullRequests(prs, connectionId) {
  if (!Array.isArray(prs) || prs.length === 0) {
    return { success: false, error: 'upsertPullRequests: no PRs to ingest' };
  }
  const repoObject = transformRepository(prs[0].repository);
  const objects = [repoObject, ...prs.slice(0, 99).map((pr) => transformPullRequest(pr))];
  return graph.setObjects({ objects, connectionId });
}

// Fetch + (when connectionId present) mirror into Teamwork Graph.
// Returns domain PR inputs for the resolver either way.
export async function syncPullRequests({ repositoryUrl, token, connectionId, fetchImpl } = {}) {
  const prs = await fetchOpenPrs({ repositoryUrl, token, fetchImpl });
  let graphResult = null;
  if (connectionId && prs.length > 0) {
    graphResult = await upsertPullRequests(prs, connectionId);
    const rejected = (graphResult && graphResult.results && graphResult.results.rejected) || [];
    if (rejected.length > 0) {
      console.warn('ShipCheck TWG setObjects partially rejected', JSON.stringify(rejected).slice(0, 400));
    }
    if (graphResult && graphResult.success === false) {
      console.warn('ShipCheck TWG setObjects failed', JSON.stringify(graphResult).slice(0, 400));
      return { success: false, count: prs.length, prs, graphResult };
    }
  }
  return { success: true, count: prs.length, prs, graphResult };
}

// graph:connector datasource handlers (manifest functions).
// Keep read-only, idempotent, inexpensive (tutorial guidance).
export async function validateConnection(request) {
  const props = (request && request.configProperties) || {};
  let parsed;
  try {
    parsed = parseRepositoryUrl(props.repositoryUrl);
  } catch (e) {
    return { success: false, message: 'repositoryUrl must look like https://github.com/<owner>/<repo>.' };
  }
  try {
    const res = await forgeFetch(`https://api.github.com/repos/${parsed.owner}/${parsed.repo}`, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'ShipCheck' },
    });
    if (res.ok) return { success: true };
    if (res.status === 404) {
      return { success: false, message: 'Repository not found (check owner/repo spelling and visibility).' };
    }
    throw new Error(`GitHub validation failed with status ${res.status}`);
  } catch (e) {
    if (e && e.message && e.message.startsWith('GitHub validation failed')) throw e;
    throw e;
  }
}

export async function onConnectionChange(request) {
  const action = request && request.action;
  const connectionId = request && request.connectionId;
  console.log(`ShipCheck connector connection change: ${action}`);
  try {
    if (connectionId && request.configProperties) {
      await kvs.setSecret(`shipcheck-connector:${connectionId}`, {
        repositoryUrl: request.configProperties.repositoryUrl || null,
        connectionId,
      });
    }
    // Mirror current open PRs into Teamwork Graph on connect/update.
    const props = (request && request.configProperties) || {};
    if (action !== 'DELETED' && connectionId && props.repositoryUrl) {
      try {
        const out = await syncPullRequests({
          repositoryUrl: props.repositoryUrl,
          token: props.token || undefined,
          connectionId,
        });
        console.log(`ShipCheck connector synced ${out.count} PRs success=${out.success} accepted=${out.graphResult && out.graphResult.results && out.graphResult.results.accepted ? out.graphResult.results.accepted.length : 0}`);
      } catch (e) {
        console.warn('connector sync failed (non-fatal)', e && e.message);
      }
    }
  } catch (e) {
    console.warn('connector config store failed (non-fatal)');
  }
  return { success: true, message: `Connection ${action} handled.` };
}
