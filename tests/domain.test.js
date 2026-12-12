import { describe, expect, it } from 'vitest';
import { findBlockers, BLOCKER_KINDS } from '../src/domain/blockers.js';
import { findStaleDocs, shippedSinceCount } from '../src/domain/staleness.js';
import { suggestOwners, confidenceForPoints } from '../src/domain/ownership.js';
import { assembleEpicCheck, summarizeEpicCheck, validateEpicKey } from '../src/domain/epic.js';

const NOW = '2026-12-10T12:00:00.000Z';
const hoursAgo = (h) => new Date(Date.parse(NOW) - h * 3600000).toISOString();
const daysAgo = (d) => hoursAgo(d * 24);

const issue = (over = {}) => ({
  key: 'PROJ-1',
  url: 'https://example.atlassian.net/browse/PROJ-1',
  issueType: 'Bug',
  statusCategory: 'In Progress',
  assigneeAccountId: 'acc-1',
  updatedAt: hoursAgo(10),
  hasQaSubtask: true,
  ...over,
});
const pr = (over = {}) => ({
  id: 'pr-1',
  number: 881,
  title: 'Fix thing',
  url: 'https://github.com/example/repo/pull/881',
  state: 'open',
  reviewStatus: 'pending',
  requestedReviewers: ['Ana'],
  issueKey: 'PROJ-1',
  updatedAt: hoursAgo(50),
  ...over,
});

describe('blockers', () => {
  it('empty epic has no blockers', () => {
    expect(findBlockers({ issues: [], pullRequests: [], now: NOW })).toEqual([]);
  });
  it('flags ownerless bug', () => {
    const out = findBlockers({ issues: [issue({ assigneeAccountId: null })], pullRequests: [], now: NOW });
    expect(out).toHaveLength(1);
    expect(out[0].kind).toBe(BLOCKER_KINDS.BUG_OWNERLESS);
    expect(out[0].key).toBe('PROJ-1');
  });
  it('does not flag assigned or done bugs', () => {
    expect(findBlockers({ issues: [issue()], pullRequests: [], now: NOW })).toEqual([]);
    expect(
      findBlockers({ issues: [issue({ assigneeAccountId: null, statusCategory: 'Done' })], pullRequests: [], now: NOW })
    ).toEqual([]);
  });
  it('flags QA-missing stories only', () => {
    const out = findBlockers({
      issues: [issue({ issueType: 'Story', hasQaSubtask: false, assigneeAccountId: 'acc-9' })],
      pullRequests: [],
      now: NOW,
    });
    expect(out.map((b) => b.kind)).toEqual([BLOCKER_KINDS.QA_MISSING]);
  });
  it('PR age buckets: 47h no, 48h+ yes, approved never', () => {
    expect(findBlockers({ issues: [], pullRequests: [pr({ updatedAt: hoursAgo(47) })], now: NOW })).toEqual([]);
    expect(findBlockers({ issues: [], pullRequests: [pr({ updatedAt: hoursAgo(48) })], now: NOW })).toHaveLength(1);
    expect(findBlockers({ issues: [], pullRequests: [pr({ reviewStatus: 'approved' })], now: NOW })).toEqual([]);
    expect(findBlockers({ issues: [], pullRequests: [pr({ state: 'closed' })], now: NOW })).toEqual([]);
  });
});

describe('staleness', () => {
  const doc = (over = {}) => ({
    pageId: '10092545',
    title: 'Spec Q2',
    url: 'https://example.atlassian.net/wiki/spaces/X/pages/10092545',
    lastUpdatedAt: daysAgo(10),
    linkedIssues: [{ key: 'PROJ-9', resolvedAt: daysAgo(2) }],
    ...over,
  });
  it('counts shipped-since-edit and flags stale docs', () => {
    expect(shippedSinceCount(doc())).toBe(1);
    const out = findStaleDocs([doc()]);
    expect(out).toHaveLength(1);
    expect(out[0].shippedSince).toBe(1);
    expect(out[0].diffHint).toContain('PROJ-9');
  });
  it('not stale when shipped before edit or no links', () => {
    expect(findStaleDocs([doc({ linkedIssues: [{ key: 'PROJ-9', resolvedAt: daysAgo(20) }] })])).toEqual([]);
    expect(findStaleDocs([doc({ linkedIssues: [] })])).toEqual([]);
  });
});

describe('ownership', () => {
  it('confidence bounded 0..0.95 and monotonic', () => {
    expect(confidenceForPoints(0)).toBe(0);
    expect(confidenceForPoints(2)).toBeLessThan(confidenceForPoints(6));
    expect(confidenceForPoints(999)).toBeLessThanOrEqual(0.95);
    expect(confidenceForPoints(999)).toBeGreaterThan(0);
  });
  it('suggests best candidate with reasons, only for targets', () => {
    const out = suggestOwners({
      targetIssueKeys: ['PROJ-1', 'PROJ-2'],
      candidatesByIssue: {
        'PROJ-1': [
          { accountId: 'acc-a', reviewedCount: 0, touchedCount: 1, editedCount: 0 },
          { accountId: 'acc-b', displayName: 'Bee', reviewedCount: 4, touchedCount: 1, editedCount: 1 },
        ],
      },
    });
    expect(out).toHaveLength(1);
    expect(out[0].suggestedAccountId).toBe('acc-b');
    expect(out[0].suggestedDisplayName).toBe('Bee');
    expect(out[0].confidence).toBeGreaterThan(0.5);
    expect(out[0].reasons.join(' ')).toContain('reviewed 4');
  });
});

describe('epic', () => {
  it('assembles defaults and summarizes counts', () => {
    const check = assembleEpicCheck({
      epicKey: 'proj-42',
      now: NOW,
      blockers: [{ kind: 'BUG_OWNERLESS' }],
      staleDocs: [{}, {}],
      ownerSuggestions: [{}],
    });
    expect(check.epicKey).toBe('PROJ-42');
    expect(check.subtasksCreated).toEqual([]);
    expect(check.queryKey).toBeNull();
    expect(summarizeEpicCheck(check)).toEqual({ blockers: 1, staleDocs: 2, ownerSuggestions: 1, totalToClear: 3 });
  });
  it('validates epic keys', () => {
    expect(validateEpicKey('PROJ-123')).toBe(true);
    expect(validateEpicKey('proj-123')).toBe(true);
    expect(validateEpicKey('nope')).toBe(false);
    expect(validateEpicKey('')).toBe(false);
    expect(() => assembleEpicCheck({ epicKey: 'bad key', now: NOW })).toThrow();
  });
});
