// Domain: release blockers. Pure functions — no network, no Forge imports.
// Input shapes are the contract T06 clients must map Jira/GitHub data into:
//   issues: [{ key, url, issueType, statusCategory, assigneeAccountId,
//              updatedAt (ISO), hasQaSubtask (bool) }]
//   pullRequests: [{ id, number, title, url, state, reviewStatus,
//                    requestedReviewers [], issueKey, updatedAt (ISO) }]

export const BLOCKER_KINDS = Object.freeze({
  PR_UNREVIEWED: 'PR_UNREVIEWED',
  BUG_OWNERLESS: 'BUG_OWNERLESS',
  QA_MISSING: 'QA_MISSING',
});

export const PR_UNREVIEWED_MIN_AGE_HRS = 48;

function ageHrs(iso, nowMs) {
  const t = Date.parse(iso || '');
  if (Number.isNaN(t)) return 0;
  return Math.max(0, Math.floor((nowMs - t) / 3600000));
}

function isDone(issue) {
  const c = String(issue.statusCategory || '').toLowerCase();
  return c === 'done' || c === 'complete' || c === 'completed';
}

export function findBlockers({ issues = [], pullRequests = [], now, minPrAgeHrs = PR_UNREVIEWED_MIN_AGE_HRS } = {}) {
  const nowMs = now ? Date.parse(now) : Date.now();
  const blockers = [];

  for (const pr of pullRequests) {
    if (String(pr.state || 'open').toLowerCase() !== 'open') continue;
    if (pr.reviewStatus === 'approved') continue;
    const hrs = ageHrs(pr.updatedAt, nowMs);
    if (hrs < minPrAgeHrs) continue;
    const reviewers = Array.isArray(pr.requestedReviewers) ? pr.requestedReviewers.join(', ') : '';
    blockers.push({
      kind: BLOCKER_KINDS.PR_UNREVIEWED,
      key: `PR-${pr.number}`,
      url: pr.url,
      ageHrs: hrs,
      owner: reviewers || undefined,
      evidence: `Open ${hrs}h without approval${pr.issueKey ? `, linked to ${pr.issueKey}` : ''}${reviewers ? `; reviewers requested: ${reviewers}` : ''}`,
    });
  }

  for (const issue of issues) {
    if (isDone(issue)) continue;
    const hrs = ageHrs(issue.updatedAt, nowMs);
    if (issue.issueType === 'Bug' && !issue.assigneeAccountId) {
      blockers.push({
        kind: BLOCKER_KINDS.BUG_OWNERLESS,
        key: issue.key,
        url: issue.url,
        ageHrs: hrs,
        evidence: `Bug with no assignee for ${hrs}h`,
      });
    }
    if (
      (issue.issueType === 'Story' || issue.issueType === 'Task') &&
      issue.hasQaSubtask === false
    ) {
      blockers.push({
        kind: BLOCKER_KINDS.QA_MISSING,
        key: issue.key,
        url: issue.url,
        ageHrs: hrs,
        owner: issue.assigneeDisplayName || issue.assigneeAccountId || undefined,
        evidence: 'No QA subtask linked',
      });
    }
  }

  const kindOrder = { PR_UNREVIEWED: 0, BUG_OWNERLESS: 1, QA_MISSING: 2 };
  blockers.sort((a, b) => kindOrder[a.kind] - kindOrder[b.kind] || b.ageHrs - a.ageHrs || String(a.key).localeCompare(String(b.key)));
  return blockers;
}
