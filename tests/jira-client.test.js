import { describe, expect, it, vi } from 'vitest';

vi.mock('@forge/api', () => ({
  route: (s, ...v) => s.reduce((a, x, i) => a + x + (v[i - 1] ?? ''), ''),
  default: {
    asUser: () => ({
      requestJira: async () => { throw new Error('network disabled in tests'); },
    }),
  },
}));

const { parseIssue } = await import('../src/clients/jira.js');

const rawIssue = (subtasks) => ({
  key: 'MSD-6',
  self: 'https://example.atlassian.net/rest/api/3/issue/10001',
  fields: {
    issuetype: { name: 'Story' },
    status: { statusCategory: { key: 'indeterminate' } },
    assignee: { accountId: 'acc-123', displayName: 'Priya Nair' },
    updated: '2026-12-12T00:00:00.000Z',
    summary: 'Reporting speed',
    subtasks,
  },
});

describe('parseIssue', () => {
  it('captures assignee display name for owner labels', () => {
    const parsed = parseIssue(rawIssue([]));
    expect(parsed.assigneeAccountId).toBe('acc-123');
    expect(parsed.assigneeDisplayName).toBe('Priya Nair');
  });

  it('detects QA subtask by type name', () => {
    const parsed = parseIssue(rawIssue([{ fields: { issuetype: { name: 'QA Task' }, summary: 'Verify' } }]));
    expect(parsed.hasQaSubtask).toBe(true);
  });

  it('detects QA follow-up by summary (ShipCheck-created subtask shape)', () => {
    const parsed = parseIssue(rawIssue([{ fields: { issuetype: { name: 'Sub-task' }, summary: 'Add QA for MSD-6' } }]));
    expect(parsed.hasQaSubtask).toBe(true);
  });

  it('extracts Confluence doc URLs from issuelinks objects', () => {
    const raw = rawIssue([]);
    raw.fields.issuelinks = [
      { object: { url: 'https://example.atlassian.net/wiki/spaces/Y/pages/111/Spec', title: 'Spec' } },
      { outwardIssue: { key: 'PROJ-2' } },
      { object: { url: 'https://example.atlassian.net/wiki/spaces/Y/pages/111/Spec' } },
    ];
    const parsed = parseIssue(raw);
    expect(parsed.docUrls).toEqual(['https://example.atlassian.net/wiki/spaces/Y/pages/111/Spec']);
  });

  it('no QA subtask when none match', () => {
    const parsed = parseIssue(rawIssue([{ fields: { issuetype: { name: 'Sub-task' }, summary: 'Polish UI' } }]));
    expect(parsed.hasQaSubtask).toBe(false);
  });
});
