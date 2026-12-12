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
import { spikeEpicSignals, extractTwgChildKeys, SHIPCHECK_QUERY_KEY } from '../twg/spike-read.js';
import { fetchOpenPrs, parseRepositoryUrl } from '../twg/connector.js';

const MAX_REMOTE_LINK_ISSUES = 50;

function ownerCandidatesByIssue(issues, targetKeys) {
  const byIssue = {};
  const doneAssignees = issues.filter((i) => i.statusCategory === 'Done' && i.assigneeAccountId);
  const byAccount = new Map();
  for (const d of doneAssignees) {
    const cur = byAccount.get(d.assigneeAccountId) || { displayName: null, count: 0 };
    cur.count += 1;
    if (!cur.displayName && d.assigneeDisplayName) cur.displayName = d.assigneeDisplayName;
    byAccount.set(d.assigneeAccountId, cur);
  }
  for (const key of targetKeys) {
    byIssue[key] = [...byAccount.entries()].map(([accountId, v]) => ({
      accountId,
      displayName: v.displayName,
      touchedCount: v.count,
      reviewedCount: 0,
      editedCount: 0,
    }));
  }
  return byIssue;
}

export async function getEpicSignalsCore(deps, epicKeyRaw, opts = {}) {
  const nowIso = deps.now();
  const nowMs = Date.parse(nowIso);
  const epicKey = normalizeEpicKey(epicKeyRaw);
  if (!validateEpicKey(epicKey)) {
    return { epicKey: epicKeyRaw || null, error: 'INVALID_EPIC_KEY', message: 'Enter a valid epic key, for example PROJ-123.' };
  }
  console.log(`getEpicSignals epic=${epicKey} force=${Boolean(opts.force)}`);

  if (!opts.force) {
    const cached = await deps.storage.getCachedEpicCheck(epicKey, EPIC_CHECK_CACHE_TTL_SEC, nowMs).catch(() => null);
    if (cached) return { ...cached, fromCache: true };
  }

  let children;
  try {
    children = await deps.jira.searchEpicChildren(epicKey);
  } catch (e) {
    console.warn(`getEpicSignals search failed status=${e && e.status} message=${e && e.message}`);
    if (e && e.needsScope) {
      return { epicKey, error: 'NEEDS_SCOPE', needsScope: true, message: 'ShipCheck needs permission to read this epic. Ask a Jira admin to approve the app scopes, then retry.' };
    }
    return { epicKey, error: 'FETCH_FAILED', message: 'Could not read this epic right now. Retry in a moment.' };
  }

  const issues = children.issues || [];
  let truncated = Boolean(children.truncated);
  if (issues.length > MAX_REMOTE_LINK_ISSUES) truncated = true;

  const linksByUrl = new Map();
  const addLink = (url, issueKey) => {
    if (!linksByUrl.has(url)) linksByUrl.set(url, new Set());
    linksByUrl.get(url).add(issueKey);
  };
  for (const issue of issues.slice(0, MAX_REMOTE_LINK_ISSUES)) {
    for (const url of issue.docUrls || []) addLink(url, issue.key);
  }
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
  let prSignalsConnected = pullRequests.length > 0;
  if (deps.isPrSignalsConnected) {
    try {
      prSignalsConnected = Boolean(await deps.isPrSignalsConnected());
    } catch (e) {
      prSignalsConnected = pullRequests.length > 0;
    }
  }
  const blockers = findBlockers({ issues, pullRequests, now: nowIso });
  const staleDocs = findStaleDocs(docs);
  const targetKeys = blockers.filter((b) => b.kind === 'BUG_OWNERLESS').map((b) => b.key);
  const ownerSuggestions = suggestOwners({
    targetIssueKeys: targetKeys,
    candidatesByIssue: ownerCandidatesByIssue(issues, targetKeys),
  });

  let queryKey = null;
  let twgChildKeys = null;
  if (deps.tryTwg) {
    try {
      const epicIssue = deps.jira.getIssue ? await deps.jira.getIssue(epicKey).catch(() => null) : null;
      const twgResult = await deps.tryTwg(epicKey, epicIssue, opts.context);
      if (twgResult && twgResult.queryKey) {
        queryKey = twgResult.queryKey;
        twgChildKeys = Array.isArray(twgResult.childKeys) ? twgResult.childKeys : null;
      }
    } catch (e) {
      queryKey = null; // TWG optional merge; native join already succeeded.
      twgChildKeys = null;
    }
  }

  const check = assembleEpicCheck({
    epicKey,
    now: nowIso,
    blockers,
    staleDocs,
    ownerSuggestions,
    queryKey,
    twgChildKeys,
    truncated,
    prSignalsConnected,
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

const FOLLOWUP_KINDS = new Set(['PR_UNREVIEWED', 'BUG_OWNERLESS', 'QA_MISSING']);
const MAX_FOLLOWUPS = 20;

// Human-confirmed writes only: caller (panel) confirms selections first.
// Assignee is editable in the panel and never auto-assigned silently.
export async function createFollowupsCore(deps, payload = {}) {
  const epicKey = normalizeEpicKey(payload.epicKey);
  if (!validateEpicKey(epicKey)) {
    return { epicKey: payload.epicKey || null, error: 'INVALID_EPIC_KEY', created: [], errors: ['Invalid epic key.'] };
  }
  const selections = Array.isArray(payload.selections) ? payload.selections : [];
  if (selections.length === 0) {
    return { epicKey, error: 'NO_SELECTIONS', created: [], errors: ['Select at least one gap to create.'] };
  }
  if (selections.length > MAX_FOLLOWUPS) {
    return { epicKey, error: 'TOO_MANY', created: [], errors: [`Create at most ${MAX_FOLLOWUPS} subtasks at once.`] };
  }
  for (const s of selections) {
    const validKey = s && (validateEpicKey(s.key) || /^PR-\d+$/.test(String(s.key || '')));
    if (!s || !FOLLOWUP_KINDS.has(s.kind) || !validKey || !s.summary || String(s.summary).trim().length === 0 || String(s.summary).length > 200) {
      return { epicKey, error: 'INVALID_SELECTION', created: [], errors: ['One selection is invalid (kind, key, or summary). Nothing was created.'] };
    }
  }

  const created = [];
  const errors = [];
  for (const s of selections) {
    try {
      const made = await deps.jira.createSubtask({
        epicKey,
        parentKey: s.kind === 'QA_MISSING' ? s.key : epicKey,
        summary: String(s.summary).trim(),
        assigneeAccountId: s.assigneeAccountId || null,
      });
      created.push({ forKey: s.key, key: made.key, url: made.url });
    } catch (e) {
      const needsScope = Boolean(e && e.needsScope);
      errors.push({ forKey: s.key, message: needsScope ? 'Permission denied (needs write:jira-work approval).' : 'Create failed for this item.' });
    }
  }

  if (created.length > 0) {
    await deps.storage
      .appendSubtaskHistory(epicKey, created.map((c) => c.key), deps.now())
      .catch((e) => console.warn('subtask history append failed', e && e.message));
    if (deps.storage.invalidateCache) {
      await deps.storage.invalidateCache(epicKey).catch(() => {});
    }
  }
  return { epicKey, created, errors };
}

// Prod TWG merge: registered persisted query (shipcheck-epic-children)
// executed with the epic ARI built from Forge context cloudId + numeric
// issue id. Any failure degrades to null; native join already succeeded.
async function tryTwgProd(epicKey, epicIssue, context) {
  const cloudId = context && context.cloudId;
  const numericId = epicIssue && epicIssue.issueIdNumeric;
  if (!cloudId || !numericId) {
    console.warn(`TWG skipped epic=${epicKey} hasCloudId=${Boolean(cloudId)} hasNumericId=${Boolean(numericId)} ctxKeys=${context ? Object.keys(context).join(',') : 'none'}`);
    return null;
  }
  try {
    const ari = `ari:cloud:jira:${cloudId}:issue/${numericId}`;
    const json = await spikeEpicSignals(ari);
    if (json && json.errors && json.errors.length) {
      console.warn('TWG persisted query failed', JSON.stringify(json.errors).slice(0, 240));
      return null;
    }
    const childKeys = extractTwgChildKeys(json);
    console.log(`TWG children epic=${epicKey} keys=${childKeys.join(',')}`);
    return { queryKey: SHIPCHECK_QUERY_KEY, childKeys };
  } catch (e) {
    console.warn('TWG persisted query failed', e && e.message);
    return null;
  }
}

const realDeps = {
  jira: jiraClient,
  confluence: confluenceClient,
  storage,
  now: () => new Date().toISOString(),
  tryTwg: tryTwgProd,
  getPullRequests: async () => {
    const cfg = await storage.getRepoConfig().catch(() => null);
    if (!cfg || !cfg.repositoryUrl) return [];
    const token = await storage.getGithubToken().catch(() => null);
    return fetchOpenPrs({ repositoryUrl: cfg.repositoryUrl, token: token || undefined });
  },
  isPrSignalsConnected: async () => {
    const cfg = await storage.getRepoConfig().catch(() => null);
    return Boolean(cfg && cfg.repositoryUrl);
  },
};

export const prodDeps = realDeps;

const resolver = new Resolver();

resolver.define('getText', () => 'ShipCheck ready');

resolver.define('getEpicSignals', (req) =>
  getEpicSignalsCore(realDeps, req.payload && req.payload.epicKey, { force: Boolean(req.payload && req.payload.force), context: req.context })
);

resolver.define('getHistory', (req) => getHistoryCore(realDeps, req.payload && req.payload.epicKey));

resolver.define('createFollowups', (req) => createFollowupsCore(realDeps, (req && req.payload) || {}));

resolver.define('getRepoConfig', async () => {
  const cfg = await storage.getRepoConfig().catch(() => null);
  const token = await storage.getGithubToken().catch(() => null);
  return { repositoryUrl: (cfg && cfg.repositoryUrl) || null, hasToken: Boolean(token) };
});

resolver.define('saveRepoConfig', async (req) => {
  const p = (req && req.payload) || {};
  try {
    parseRepositoryUrl(p.repositoryUrl);
  } catch (e) {
    return { ok: false, message: e.message };
  }
  await storage.setRepoConfig(String(p.repositoryUrl).trim());
  if (p.token) await storage.setGithubToken(String(p.token));
  const token = await storage.getGithubToken().catch(() => null);
  return { ok: true, hasToken: Boolean(token) };
});

resolver.define('deleteRepoConfig', async () => {
  await storage.deleteRepoConfig().catch(() => {});
  await storage.deleteGithubToken().catch(() => {});
  return { ok: true };
});

export const handler = resolver.getDefinitions();
