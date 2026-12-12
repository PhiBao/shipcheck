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
    delete: async () => {},
    getSecret: async () => null,
    setSecret: async () => {},
    deleteSecret: async () => {},
  },
}));
vi.mock('@forge/teamwork-graph', () => ({
  graph: { setObjects: async () => ({ success: true }) },
}));

const core = await import('../src/resolvers/index.js');

function deps(over = {}) {
  const calls = [];
  return {
    calls,
    deps: {
      now: () => '2026-12-10T12:00:00.000Z',
      storage: {
        getCachedEpicCheck: async () => null,
        setCachedEpicCheck: async () => {},
        getHistory: async () => [],
        appendHistory: async () => {},
        appendSubtaskHistory: async () => {},
        invalidateCache: async () => {},
      },
      jira: {
        searchEpicChildren: over.search || (async () => ({ issues: [], truncated: false })),
        getRemoteLinks: async () => [],
        createSubtask: async (a) => { calls.push(a); return { key: 'PROJ-500', url: '/browse/PROJ-500' }; },
      },
      confluence: { getDocByUrl: async () => null },
    },
  };
}

describe('abuse guards', () => {
  it('rejects malformed epic keys without throwing', async () => {
    for (const bad of ['', 'PROJ-', 'PROJ-1; DROP TABLE', 'nope', null, 123]) {
      const out = await core.getEpicSignalsCore(deps().deps, bad);
      expect(out.error).toBe('INVALID_EPIC_KEY');
    }
    const hist = await core.getHistoryCore(deps().deps, 'bad key');
    expect(hist.error).toBe('INVALID_EPIC_KEY');
    expect(hist.entries).toEqual([]);
  });

  it('normalizes lowercase epic keys', async () => {
    const out = await core.getEpicSignalsCore(deps().deps, 'proj-42');
    expect(out.epicKey).toBe('PROJ-42');
    expect(out.blockers).toEqual([]);
  });

  it('maps scope errors and fetch failures to structured results', async () => {
    const scopeErr = new Error('denied');
    scopeErr.needsScope = true;
    const a = deps({ search: async () => { throw scopeErr; } });
    expect((await core.getEpicSignalsCore(a.deps, 'PROJ-42')).error).toBe('NEEDS_SCOPE');
    const b = deps({ search: async () => { throw new Error('boom'); } });
    expect((await core.getEpicSignalsCore(b.deps, 'PROJ-42')).error).toBe('FETCH_FAILED');
  });

  it('createFollowups caps selections and summary length, creates nothing on abuse', async () => {
    const f = deps();
    const many = Array.from({ length: 21 }, (_, i) => ({ kind: 'BUG_OWNERLESS', key: `PROJ-${i + 1}`, summary: 'Assign owner' }));
    expect((await core.createFollowupsCore(f.deps, { epicKey: 'PROJ-42', selections: many })).error).toBe('TOO_MANY');
    const long = [{ kind: 'BUG_OWNERLESS', key: 'PROJ-1', summary: 'x'.repeat(201) }];
    expect((await core.createFollowupsCore(f.deps, { epicKey: 'PROJ-42', selections: long })).error).toBe('INVALID_SELECTION');
    expect((await core.createFollowupsCore(f.deps, { epicKey: 'PROJ-42', selections: [null] })).error).toBe('INVALID_SELECTION');
    expect(f.calls).toEqual([]);
  });
});
