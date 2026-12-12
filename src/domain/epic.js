// Domain: EpicCheck assembly + shared guards. Pure functions.
// EpicCheck shape (PHASE7-12): { epicKey, checkedAt, blockers, staleDocs,
//   ownerSuggestions, subtasksCreated, queryKey, cacheTtl, truncated? }

export const EPIC_CHECK_CACHE_TTL_SEC = 600;

const EPIC_KEY_RE = /^[A-Z][A-Z0-9_]*-\d+$/;

export function validateEpicKey(key) {
  return typeof key === 'string' && EPIC_KEY_RE.test(key.trim().toUpperCase());
}

export function normalizeEpicKey(key) {
  return typeof key === 'string' ? key.trim().toUpperCase() : '';
}

export function assembleEpicCheck({
  epicKey,
  now,
  blockers = [],
  staleDocs = [],
  ownerSuggestions = [],
  queryKey = null,
  twgChildKeys = null,
  cacheTtlSec = EPIC_CHECK_CACHE_TTL_SEC,
  truncated = false,
  prSignalsConnected = false,
} = {}) {
  const normalized = normalizeEpicKey(epicKey);
  if (!validateEpicKey(normalized)) {
    throw new Error(`assembleEpicCheck: invalid epic key ${JSON.stringify(epicKey)}`);
  }
  return {
    epicKey: normalized,
    checkedAt: now || new Date().toISOString(),
    blockers,
    staleDocs,
    ownerSuggestions,
    subtasksCreated: [],
    queryKey: queryKey || null,
    twgChildKeys: Array.isArray(twgChildKeys) ? twgChildKeys : null,
    cacheTtl: cacheTtlSec,
    truncated: Boolean(truncated),
    prSignalsConnected: Boolean(prSignalsConnected),
  };
}

export function summarizeEpicCheck(check) {
  const blockers = (check && check.blockers) || [];
  const staleDocs = (check && check.staleDocs) || [];
  const ownerSuggestions = (check && check.ownerSuggestions) || [];
  return {
    blockers: blockers.length,
    staleDocs: staleDocs.length,
    ownerSuggestions: ownerSuggestions.length,
    totalToClear: blockers.length + staleDocs.length,
  };
}
