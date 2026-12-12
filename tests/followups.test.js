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

const { createFollowupsCore } = await import('../src/resolvers/index.js');

function fakeDeps(over = {}) {
  const calls = [];
  const history = [];
  let invalidated = false;
  return {
    calls,
    history,
    wasInvalidated: () => invalidated,
    deps: {
      now: () => '2026-12-10T12:00:00.000Z',
      jira: {
        createSubtask: async (args) => {
          calls.push(args);
          if (over.failKey && args.summary.includes(over.failKey)) {
            const e = new Error('denied');
            e.needsScope = true;
            throw e;
          }
          return { key: `PROJ-${100 + calls.length}`, url: '/browse/PROJ-x' };
        },
      },
      storage: {
        appendSubtaskHistory: async (epicKey, keys, nowIso) => { history.push({ epicKey, keys, nowIso }); },
        invalidateCache: async () => { invalidated = true; },
      },
    },
  };
}

const sel = (over = {}) => ({ kind: 'BUG_OWNERLESS', key: 'PROJ-119', summary: 'Assign owner for PROJ-119', assigneeAccountId: 'acc-priya', ...over });

describe('createFollowupsCore', () => {
  it('rejects invalid epic, empty and invalid selections without creating', async () => {
    const f = fakeDeps();
    expect((await createFollowupsCore(f.deps, { epicKey: 'bad', selections: [sel()] })).error).toBe('INVALID_EPIC_KEY');
    expect((await createFollowupsCore(f.deps, { epicKey: 'PROJ-42', selections: [] })).error).toBe('NO_SELECTIONS');
    expect((await createFollowupsCore(f.deps, { epicKey: 'PROJ-42', selections: [sel({ kind: 'HACK' })] })).error).toBe('INVALID_SELECTION');
    expect(f.calls).toEqual([]);
  });

  it('creates confirmed subtasks, records history, invalidates cache', async () => {
    const f = fakeDeps();
    const out = await createFollowupsCore(f.deps, { epicKey: 'PROJ-42', selections: [sel()] });
    expect(out.created).toHaveLength(1);
    expect(out.created[0].forKey).toBe('PROJ-119');
    expect(f.history).toHaveLength(1);
    expect(f.wasInvalidated()).toBe(true);
  });

  it('QA follow-ups are parented to the story so re-check clears', async () => {
    const f = fakeDeps();
    const out = await createFollowupsCore(f.deps, {
      epicKey: 'PROJ-42',
      selections: [sel({ kind: 'QA_MISSING', key: 'PROJ-120', summary: 'Add QA for PROJ-120' })],
    });
    expect(out.created).toHaveLength(1);
    expect(f.calls[0].parentKey).toBe('PROJ-120');
    expect(f.calls[0].epicKey).toBe('PROJ-42');
  });

  it('partial failure is reported per item, successes kept', async () => {
    const f = fakeDeps({ failKey: 'PROJ-119' });
    const out = await createFollowupsCore(f.deps, {
      epicKey: 'PROJ-42',
      selections: [sel(), sel({ kind: 'QA_MISSING', key: 'PROJ-120', summary: 'Add QA for PROJ-120' })],
    });
    expect(out.created).toHaveLength(1);
    expect(out.errors[0].forKey).toBe('PROJ-119');
    expect(out.errors[0].message).toContain('Permission denied');
  });
});
