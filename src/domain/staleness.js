// Domain: stale linked docs. Pure functions — no network.
// Input docs: [{ pageId, title, url, lastUpdatedAt (ISO),
//                linkedIssues: [{ key, resolvedAt (ISO) }] }]

export const DEFAULT_MIN_SHIPPED_SINCE = 1;

export function shippedSinceCount(doc) {
  const edited = Date.parse(doc.lastUpdatedAt || '');
  if (Number.isNaN(edited) || !Array.isArray(doc.linkedIssues)) return 0;
  return doc.linkedIssues.filter((i) => {
    const r = Date.parse(i.resolvedAt || '');
    return !Number.isNaN(r) && r > edited;
  }).length;
}

export function findStaleDocs(docs = [], { minShippedSince = DEFAULT_MIN_SHIPPED_SINCE } = {}) {
  const stale = [];
  for (const doc of docs) {
    const shippedSince = shippedSinceCount(doc);
    if (shippedSince < minShippedSince) continue;
    const firstShipped = (doc.linkedIssues || []).find((i) => Date.parse(i.resolvedAt || '') > Date.parse(doc.lastUpdatedAt || ''));
    stale.push({
      pageId: doc.pageId,
      title: doc.title,
      url: doc.url,
      lastUpdated: doc.lastUpdatedAt,
      shippedSince,
      diffHint: `${shippedSince} linked issue${shippedSince === 1 ? '' : 's'} shipped since last edit${firstShipped ? ` (first: ${firstShipped.key})` : ''}`,
    });
  }
  stale.sort((a, b) => b.shippedSince - a.shippedSince || String(a.lastUpdated).localeCompare(String(b.lastUpdated)));
  return stale;
}
