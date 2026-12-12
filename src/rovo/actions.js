// Rovo action handlers (GET, read-only). Single implementation shared by
// rovo:agent actions, rovo:skill tools, and rovo:mcp tools (manifest wiring).
// Each handler delegates to getEpicSignalsCore with prod deps, then formats
// one section as markdown the agent can cite. Never writes; never trusts
// LLM-extracted inputs for auth (payload.context is logged for debugging).
import { getEpicSignalsCore, prodDeps } from '../resolvers/index.js';

function epicKeyFromPayload(payload) {
  const p = payload || {};
  return (
    p.epicKey ||
    (p.context && p.context.jira && p.context.jira.issueKey) ||
    (p.context && p.context.issueKey) ||
    null
  );
}

function logContext(payload) {
  const ctx = payload && payload.context;
  console.log(`ShipCheck action module=${(ctx && ctx.moduleKey) || 'unknown'} epic=${epicKeyFromPayload(payload) || '(missing)'}`);
}

async function loadCheck(payload) {
  logContext(payload);
  const epicKey = epicKeyFromPayload(payload);
  if (!epicKey || typeof epicKey !== 'string') {
    return { errorText: 'Missing epicKey. Ask the user for the epic key (for example PROJ-123), then retry.' };
  }
  const check = await getEpicSignalsCore(prodDeps, epicKey);
  if (check.error) {
    return { errorText: check.needsScope ? 'Permission needed: ' + check.message : check.message || check.error };
  }
  return { check };
}

export function formatBlockers(check) {
  const blockers = (check && check.blockers) || [];
  if (blockers.length === 0) return `No blockers for ${check.epicKey}.`;
  const lines = blockers.map((b) => {
    const what =
      b.kind === 'PR_UNREVIEWED' ? 'unreviewed PR' : b.kind === 'BUG_OWNERLESS' ? 'ownerless bug' : 'missing QA subtask';
    return `- ${b.key} (${what}, ${b.ageHrs}h): ${b.evidence}${b.url ? ` — ${b.url}` : ''}`;
  });
  return [`Blockers for ${check.epicKey}:`, ...lines].join('\n');
}

export function formatStaleDocs(check) {
  const docs = (check && check.staleDocs) || [];
  if (docs.length === 0) return `No stale linked docs for ${check.epicKey}.`;
  const lines = docs.map((d) => `- [${d.title}](${d.url || d.pageId}) — ${d.diffHint} (last edited ${d.lastUpdated})`);
  return [`Stale docs for ${check.epicKey}:`, ...lines].join('\n');
}

export function formatOwners(check) {
  const owners = (check && check.ownerSuggestions) || [];
  if (owners.length === 0) return `No ownership suggestions for ${check.epicKey}.`;
  const lines = owners.map(
    (o) => `- ${o.issueKey} → ${o.suggestedDisplayName || o.suggestedAccountId} (${Math.round(o.confidence * 100)}%): ${o.reasons.join(', ')}`
  );
  return [`Ownership suggestions for ${check.epicKey} (confirm in the ShipCheck panel):`, ...lines].join('\n');
}

export async function blockersForEpic(payload) {
  const { check, errorText } = await loadCheck(payload);
  return errorText || formatBlockers(check);
}

export async function staleDocsForEpic(payload) {
  const { check, errorText } = await loadCheck(payload);
  return errorText || formatStaleDocs(check);
}

export async function suggestOwner(payload) {
  const { check, errorText } = await loadCheck(payload);
  return errorText || formatOwners(check);
}
