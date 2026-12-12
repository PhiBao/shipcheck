// Domain: ownership suggestions from people signals. Pure functions.
// Input candidatesByIssue: { [issueKey]: [{ accountId, displayName,
//   reviewedCount, touchedCount, editedCount }] }

export function confidenceForPoints(points) {
  if (!points || points <= 0) return 0;
  return Math.min(0.95, Math.round((points / 6) * 100) / 100);
}

function reasonsFor(c) {
  const reasons = [];
  if (c.reviewedCount > 0) reasons.push(`reviewed ${c.reviewedCount} linked PR${c.reviewedCount === 1 ? '' : 's'}`);
  if (c.touchedCount > 0) reasons.push(`touched ${c.touchedCount} linked issue${c.touchedCount === 1 ? '' : 's'}`);
  if (c.editedCount > 0) reasons.push(`edited linked docs ${c.editedCount}×`);
  return reasons;
}

export function suggestOwners({ targetIssueKeys = [], candidatesByIssue = {} } = {}) {
  const suggestions = [];
  for (const issueKey of targetIssueKeys) {
    const candidates = Array.isArray(candidatesByIssue[issueKey]) ? candidatesByIssue[issueKey] : [];
    let best = null;
    for (const c of candidates) {
      if (!c.accountId) continue;
      const points = (c.reviewedCount || 0) * 2 + (c.touchedCount || 0) + (c.editedCount || 0);
      const confidence = confidenceForPoints(points);
      if (confidence <= 0) continue;
      const candidate = {
        issueKey,
        suggestedAccountId: c.accountId,
        suggestedDisplayName: c.displayName || null,
        confidence,
        reasons: reasonsFor(c),
      };
      if (!best || candidate.confidence > best.confidence) best = candidate;
    }
    if (best) suggestions.push(best);
  }
  suggestions.sort((a, b) => b.confidence - a.confidence || String(a.issueKey).localeCompare(String(b.issueKey)));
  return suggestions;
}
