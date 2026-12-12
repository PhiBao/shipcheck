import { describe, expect, it, vi } from 'vitest';

vi.mock('@forge/resolver', () => ({
  default: class {
    define() {}
    getDefinitions() {
      return async () => ({});
    }
  },
}));
vi.mock('@forge/api', () => ({
  route: (s, ...v) => s.reduce((a, x, i) => a + x + (v[i - 1] ?? ''), ''),
  default: {
    asUser: () => ({
      requestJira: async () => { throw new Error('network disabled in tests'); },
      requestConfluence: async () => { throw new Error('network disabled in tests'); },
      requestTeamworkGraph: async () => { throw new Error('network disabled in tests'); },
    }),
  },
}));
vi.mock('@forge/kvs', () => ({
  kvs: {
    get: async () => null,
    set: async () => {},
    getSecret: async () => null,
    setSecret: async () => {},
    deleteSecret: async () => {},
  },
}));
vi.mock('@forge/teamwork-graph', () => ({
  graph: { setObjects: async () => ({ success: true }) },
}));

const { getEpicSignalsCore } = await import('../src/resolvers/index.js');

const NOW = '2026-12-10T12:00:00.000Z';
const daysAgo = (d) => new Date(Date.parse(NOW) - d * 86400000).toISOString();

function fakeDeps() {
  const cache = new Map();
  const history = new Map();
  return {
    now: () => NOW,
    tryTwg: async () => ({ queryKey: 'test-query-key', childKeys: ['PROJ-9', 'PROJ-1'] }),
    storage: {
      getCachedEpicCheck: async (k) => cache.get(k) || null,
      setCachedEpicCheck: async (k, v) => { cache.set(k, v); },
      getHistory: async (k) => history.get(k) || [],
      appendHistory: async (k, e) => { history.set(k, [...(history.get(k) || []), e]); },
    },
    jira: {
      searchEpicChildren: async () => ({
        truncated: false,
        issues: [
          { key: 'PROJ-1', url: '/browse/PROJ-1', issueType: 'Bug', statusCategory: 'In Progress', assigneeAccountId: null, updatedAt: daysAgo(6), hasQaSubtask: true },
          { key: 'PROJ-9', url: '/browse/PROJ-9', issueType: 'Story', statusCategory: 'Done', assigneeAccountId: 'acc-priya', updatedAt: daysAgo(2), resolvedAt: daysAgo(2), hasQaSubtask: true },
        ],
      }),
      getRemoteLinks: async () => [
        { url: 'https://example.atlassian.net/wiki/spaces/Y/pages/111/Spec', title: 'Spec', issueKey: 'PROJ-9' },
      ],
    },
    confluence: {
      getDocByUrl: async (url, linkedIssues) => ({
        pageId: '111',
        title: 'Spec',
        url,
        lastUpdatedAt: daysAgo(10),
        linkedIssues,
      }),
    },
  };
}

describe('getEpicSignalsCore', () => {
  it('returns structured error for invalid epic keys', async () => {
    const out = await getEpicSignalsCore(fakeDeps(), 'bad key');
    expect(out.error).toBe('INVALID_EPIC_KEY');
  });

  it('assembles 3 sections from fake clients and merges TWG key', async () => {
    const check = await getEpicSignalsCore(fakeDeps(), 'PROJ-42');
    expect(check.epicKey).toBe('PROJ-42');
    expect(check.blockers.map((b) => b.kind)).toContain('BUG_OWNERLESS');
    expect(check.staleDocs).toHaveLength(1);
    expect(check.ownerSuggestions).toHaveLength(1);
    expect(check.ownerSuggestions[0].suggestedAccountId).toBe('acc-priya');
    expect(check.queryKey).toBe('test-query-key');
    expect(check.twgChildKeys).toEqual(['PROJ-9', 'PROJ-1']);
  });

  it('second call hits cache', async () => {
    const deps = fakeDeps();
    await getEpicSignalsCore(deps, 'PROJ-42');
    const second = await getEpicSignalsCore(deps, 'PROJ-42');
    expect(second.fromCache).toBe(true);
  });
});
