// Jira client: Forge backend REST calls mapped to domain input shapes.
// Uses api.asUser().requestJira (permission-scoped to calling user).
// Errors: thrown Error carries .status; 401/403 set .needsScope = true.
import api, { route } from '@forge/api';

const FIELDS = ['summary', 'issuetype', 'status', 'assignee', 'updated', 'resolutiondate', 'subtasks', 'issuelinks'];
const PAGE_SIZE = 50;
const MAX_PAGES = 4; // 200 issues max per check (25s budget guard)

async function jiraFetch(path, options) {
  const res = await api.asUser().requestJira(path, options);
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    const err = new Error(`Jira ${res.status}: ${String(body).slice(0, 300)}`);
    err.status = res.status;
    err.needsScope = res.status === 401 || res.status === 403;
    throw err;
  }
  return res.json();
}

function browseUrl(raw) {
  // raw.self is .../rest/api/3/issue/<id>; browsable URL swaps the path.
  if (raw && raw.self && raw.key) {
    return raw.self.replace(/\/rest\/api\/3\/issue\/[^/]+$/, `/browse/${raw.key}`);
  }
  return raw && raw.key ? `/browse/${raw.key}` : undefined;
}

// Web/Confluence links carried on issuelinks[].object (in addition to remotelinks).
export function extractDocUrls(fields) {
  const urls = new Set();
  for (const l of (fields && fields.issuelinks) || []) {
    const u = l.object && l.object.url;
    if (u) urls.add(u);
  }
  return [...urls];
}

export function parseIssue(raw) {
  const f = (raw && raw.fields) || {};
  const subtasks = Array.isArray(f.subtasks) ? f.subtasks : [];
  const hasQaSubtask = subtasks.some((s) => {
    const sf = s.fields || {};
    const typeName = (sf.issuetype && sf.issuetype.name) || '';
    return /qa|test/i.test(typeName) || /qa|test/i.test(sf.summary || '');
  });
  const catKey = f.status && f.status.statusCategory && f.status.statusCategory.key;
  return {
    key: raw.key,
    issueIdNumeric: raw.id ? String(raw.id) : null,
    url: browseUrl(raw),
    issueType: (f.issuetype && f.issuetype.name) || 'Unknown',
    statusCategory: catKey === 'done' ? 'Done' : 'In Progress',
    assigneeAccountId: (f.assignee && f.assignee.accountId) || null,
    assigneeDisplayName: (f.assignee && f.assignee.displayName) || null,
    updatedAt: f.updated,
    resolvedAt: f.resolutiondate || null,
    hasQaSubtask,
    docUrls: extractDocUrls(f),
    summary: f.summary || '',
  };
}

export async function getIssue(issueKey) {
  const raw = await jiraFetch(route`/rest/api/3/issue/${issueKey}?fields=${FIELDS.join(',')}`);
  return parseIssue(raw);
}

// Children of an epic via parent JQL, paginated (nextPageToken, search/jql).
export async function searchEpicChildren(epicKey) {
  const issues = [];
  let nextPageToken;
  let truncated = false;
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const body = { jql: `parent = ${epicKey} ORDER BY created ASC`, fields: FIELDS, maxResults: PAGE_SIZE };
    if (nextPageToken) body.nextPageToken = nextPageToken;
    const data = await jiraFetch(route`/rest/api/3/search/jql`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    for (const raw of data.issues || []) issues.push(parseIssue(raw));
    nextPageToken = data.nextPageToken;
    if (data.isLast || !nextPageToken) break;
    if (page === MAX_PAGES - 1) truncated = true;
  }
  return { issues, truncated };
}

export async function getRemoteLinks(issueKey) {
  try {
    const data = await jiraFetch(route`/rest/api/3/issue/${issueKey}/remotelink`);
    const links = Array.isArray(data) ? data : [];
    return links
      .map((l) => ({ url: l.url, title: l.title, issueKey }))
      .filter((l) => l.url);
  } catch (e) {
    if (e && e.needsScope) throw e;
    return [];
  }
}

// T08 uses this via resolver (kept here as the single Jira-write seam).
// parentKey defaults to the epic; QA follow-ups pass the story key so the
// new subtask actually clears the story's missing-QA signal on re-check.
export async function createSubtask({ epicKey, parentKey, summary, assigneeAccountId }) {
  const parent = parentKey || epicKey;
  const fields = {
    project: { key: parent.split('-')[0] },
    parent: { key: parent },
    issuetype: { name: 'Sub-task' },
    summary,
  };
  if (assigneeAccountId) fields.assignee = { accountId: assigneeAccountId };
  const data = await jiraFetch(route`/rest/api/3/issue`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields }),
  });
  return { key: data.key, url: browseUrl(data) };
}
