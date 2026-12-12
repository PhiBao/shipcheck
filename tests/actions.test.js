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

const actions = await import('../src/rovo/actions.js');
const tools = await import('../src/mcp/tools.js');

const CHECK = {
  epicKey: 'PROJ-42',
  blockers: [{ kind: 'BUG_OWNERLESS', key: 'PROJ-119', url: '/browse/PROJ-119', ageHrs: 144, evidence: 'Bug with no assignee for 144h' }],
  staleDocs: [{ pageId: '111', title: 'Spec Q2', url: '/wiki/pages/111', lastUpdated: '2026-10-30T00:00:00.000Z', shippedSince: 3, diffHint: '3 linked issues shipped since last edit' }],
  ownerSuggestions: [{ issueKey: 'PROJ-119', suggestedAccountId: 'acc-priya', confidence: 0.83, reasons: ['touched 3 linked issues'] }],
};

describe('action formatters', () => {
  it('formats each section with citations', () => {
    expect(actions.formatBlockers(CHECK)).toContain('PROJ-119');
    expect(actions.formatStaleDocs(CHECK)).toContain('Spec Q2');
    expect(actions.formatOwners(CHECK)).toContain('acc-priya');
  });
  it('handles empty sections plainly', () => {
    const empty = { epicKey: 'PROJ-42', blockers: [], staleDocs: [], ownerSuggestions: [] };
    expect(actions.formatBlockers(empty)).toContain('No blockers');
    expect(actions.formatOwners(empty)).toContain('No ownership suggestions');
  });
  it('MCP map matches handler names', () => {
    expect(Object.keys(tools.MCP_TOOL_ACTIONS)).toEqual(['blockersForEpic', 'staleDocsForEpic', 'ownerSuggestions']);
    expect(typeof tools.blockersForEpic).toBe('function');
  });
  it('builds MCP endpoint from ARI and rejects placeholder', () => {
    const uuid = '11111111-2222-3333-4444-555555555555';
    expect(tools.mcpEndpoint(`ari:cloud:ecosystem::app/${uuid}`)).toBe(`https://mcp.atlassian.com/forge/${uuid}`);
    expect(() => tools.mcpEndpoint('ari:cloud:ecosystem::app/00000000-0000-0000-0000-000000000000')).toThrow();
    expect(() => tools.mcpEndpoint('nope')).toThrow();
  });
});

describe('action handlers (network disabled)', () => {
  it('asks for epicKey when missing', async () => {
    expect(await actions.blockersForEpic({})).toContain('Missing epicKey');
  });
  it('surfaces core fetch failure instead of inventing results', async () => {
    const out = await actions.blockersForEpic({ epicKey: 'PROJ-42' });
    expect(out).toContain('Could not read this epic');
  });
});
