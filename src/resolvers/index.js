// Resolver: panel API (getEpicSignals, getHistory) over injected clients.
// Core orchestration is exported for tests (deps injected); prod defines
// below wire the real Forge clients. PR signals come from T12 ingest
// (empty until then) — native mode never fabricates review state.
import Resolver from '@forge/resolver';
import { findBlockers } from '../domain/blockers.js';
import { findStaleDocs } from '../domain/staleness.js';
import { suggestOwners } from '../domain/ownership.js';
import {
  assembleEpicCheck,
  summarizeEpicCheck,
  validateEpicKey,
  normalizeEpicKey,
  EPIC_CHECK_CACHE_TTL_SEC,
} from '../domain/epic.js';
import * as jiraClient from '../clients/jira.js';
import * as confluenceClient from '../clients/confluence.js';
import * as storage from '../storage/history.js';
import { spikeEpicSignals } from '../twg/spike-read.js';

const MAX_REMOTE_LINK_ISSUES = 50;

function ownerCandidatesByIssue(issues, targetKeys) {
  const byIssue = {};
  const doneAssignees = issues.filter((i) => i.statusCategory === 'Done' && i.assigneeAccountId);
  for (const key of targetKeys) {
    const counts = new Map();
    for (const d of doneAssignees) {
      counts.set(d.assigneeAccountId, (counts.get(d.assigneeAccountId) || 0) + 1);
    }
    byIssue[key] = [...counts.entries()].map(([accountId, touched]) => ({
      accountId,
      touchedCount: touched,
      reviewedCount: 0,
      editedCount: 0,
    }));
  }
  return byIssue;
}

export async function getEpicSignalsCore(deps, epicKeyRaw) {
  const nowIso = deps.now();
  const nowMs = Date.parse(nowIso);
  const epicKey = normalizeEpicKey(epicKeyRaw);
  if (!validateEpicKey(epicKey)) {
    return { epicKey: epicKeyRaw || null, error: 'INVALID_EPIC_KEY', message: 'Enter a valid epic key, for example PROJ-123.' };
  }

  const cached = await deps.storage.getCachedEpicCheck(epicKey, EPIC_CHECK_CACHE_TTL_SEC, nowMs).catch(() => null);
  if (cached) return { ...cached, fromCache: true };

  let children;
  try {
    children = await deps.jira.searchEpicChildren(epicKey);
  } catch (e) {
    if (e && e.needsScope) {
      return { epicKey, error: 'NEEDS_SCOPE', needsScope: true, message: 'ShipCheck needs permission to read this epic. Ask a Jira admin to approve the app scopes, then retry.' };
    }
    return { epicKey, error: 'FETCH_FAILED', message: 'Could not read this epic right now. Retry in a moment.' };
  }

  const issues = children.issues || [];
  let truncated = Boolean(children.truncated);
  if (issues.length > MAX_REMOTE_LINK_ISSUES) truncated = true;

  const linksByUrl = new Map();
  for (const issue of issues.slice(0, MAX_REMOTE_LINK_ISSUES)) {
    const links = await deps.jira.getRemoteLinks(issue.key).catch(() => []);
    for (const link of links) {
      if (!linksByUrl.has(link.url)) linksByUrl.set(link.url, new Set());
      linksByUrl.get(link.url).add(link.issueKey);
    }
  }

  const docs = [];
  for (const [url, keys] of linksByUrl) {
    const linkedIssues = issues
      .filter((i) => keys.has(i.key) && i.resolvedAt)
      .map((i) => ({ key: i.key, resolvedAt: i.resolvedAt }));
    const doc = await deps.confluence.getDocByUrl(url, linkedIssues).catch(() => null);
    if (doc) docs.push(doc);
  }

  const pullRequests = deps.getPullRequests ? await deps.getPullRequests(epicKey, issues).catch(() => []) : [];
  const blockers = findBlockers({ issues, pullRequests, now: nowIso });
  const staleDocs = findStaleDocs(docs);
  const targetKeys = blockers.filter((b) => b.kind === 'BUG_OWNERLESS').map((b) => b.key);
  const ownerSuggestions = suggestOwners({
    targetIssueKeys: targetKeys,
    candidatesByIssue: ownerCandidatesByIssue(issues, targetKeys),
  });

  let queryKey = null;
  if (deps.tryTwg) {
    try {
      queryKey = (await deps.tryTwg(epicKey)) || null;
    } catch (e) {
      queryKey = null; // TWG optional merge; native join already succeeded.
    }
  }

  const check = assembleEpicCheck({
    epicKey,
    now: nowIso,
    blockers,
    staleDocs,
    ownerSuggestions,
    queryKey,
    truncated,
  });

  await deps.storage.setCachedEpicCheck(epicKey, check).catch((e) => console.warn('cache write failed', e && e.message));
  await deps.storage
    .appendHistory(epicKey, { checkedAt: nowIso, summary: summarizeEpicCheck(check), subtasksCreated: [] })
    .catch((e) => console.warn('history append failed', e && e.message));
  return check;
}

export async function getHistoryCore(deps, epicKeyRaw) {
  const epicKey = normalizeEpicKey(epicKeyRaw);
  if (!validateEpicKey(epicKey)) {
    return { epicKey: epicKeyRaw || null, error: 'INVALID_EPIC_KEY', entries: [] };
  }
  return { epicKey, entries: await deps.storage.getHistory(epicKey) };
}

// Prod TWG merge is dormant until the T03 spike registers a persisted
// query + epic ARI mapping (founder login step). Failures degrade to null.
async function tryTwgProd() {
  try {
    await spikeEpicSignals('ari:cloud:jira:REPLACE_CLOUD_ID:issue/REPLACE_ID');
    return null;
  } catch (e) {
    return null;
  }
}

const realDeps = {
  jira: jiraClient,
  confluence: confluenceClient,
  storage,
  now: () => new Date().toISOString(),
  tryTwg: tryTwgProd,
  getPullRequests: async () => [],
};

const resolver = new Resolver();

resolver.define('getText', () => 'ShipCheck ready');

resolver.define('getEpicSignals', (req) => getEpicSignalsCore(realDeps, req.payload && req.payload.epicKey));

resolver.define('getHistory', (req) => getHistoryCore(realDeps, req.payload && req.payload.epicKey));

export const handler = resolver.getBindings();
