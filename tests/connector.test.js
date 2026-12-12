import { describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ fetch: vi.fn(), setObjects: vi.fn(async () => ({ success: true })) }));

vi.mock('@forge/api', () => ({ fetch: (...a) => mocks.fetch(...a) }));
vi.mock('@forge/teamwork-graph', () => ({ graph: { setObjects: (...a) => mocks.setObjects(...a) } }));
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

const connector = await import('../src/twg/connector.js');

const ghPr = (over = {}) => ({
  id: 555,
  number: 881,
  title: 'PROJ-7 fix flaky test',
  body: null,
  html_url: 'https://github.com/example/repo/pull/881',
  draft: false,
  requested_reviewers: [{ login: 'ana' }],
  user: { login: 'bob' },
  head: { ref: 'fix/flaky' },
  created_at: '2026-12-08T12:00:00Z',
  updated_at: '2026-12-08T12:00:00Z',
  ...over,
});

describe('connector', () => {
  it('parses github repo URLs and rejects others', () => {
    expect(connector.parseRepositoryUrl('https://github.com/example/repo')).toEqual({ owner: 'example', repo: 'repo' });
    expect(connector.parseRepositoryUrl('https://github.com/example/repo.git')).toEqual({ owner: 'example', repo: 'repo' });
    expect(() => connector.parseRepositoryUrl('https://evil.example/x/y')).toThrow();
    expect(() => connector.parseRepositoryUrl('https://github.com/../etc')).toThrow();
  });

  it('maps PRs with issue-key heuristic, never fabricates approval', () => {
    const mapped = connector.mapPullRequest(ghPr());
    expect(mapped.issueKey).toBe('PROJ-7');
    expect(mapped.reviewStatus).toBe('pending');
    expect(mapped.requestedReviewers).toEqual(['ana']);
    expect(connector.mapPullRequest(ghPr({ draft: false, requested_reviewers: [], title: 'no key', head: { ref: 'PROJ-9-x' } })).issueKey).toBe('PROJ-9');
  });

  it('transforms to TWG object with issueIdOrKeys association', () => {
    const obj = connector.transformPullRequest(connector.mapPullRequest(ghPr()), '2026-12-10T12:00:00.000Z');
    expect(obj.associations.set[0].associationType).toBe('issueIdOrKeys');
    expect(obj.associations.set[0].values).toEqual(['PROJ-7']);
    expect(obj.displayName).toContain('PROJ-7');
  });

  it('upgrades aged PRs with real approval verdict from reviews API', async () => {
    mocks.fetch.mockImplementation(async (url) => {
      if (String(url).includes('/reviews')) {
        return { ok: true, json: async () => [{ state: 'APPROVED' }] };
      }
      return { ok: true, json: async () => [ghPr()] };
    });
    const prs = await connector.fetchOpenPrs({
      repositoryUrl: 'https://github.com/example/repo',
      token: 'test-token-not-real',
      nowMs: Date.parse('2026-12-12T00:00:00Z'),
    });
    expect(prs[0].reviewStatus).toBe('approved');
  });

  it('onConnectionChange CREATED syncs PRs into Teamwork Graph', async () => {
    mocks.fetch.mockResolvedValue({ ok: true, json: async () => [ghPr()] });
    mocks.setObjects.mockClear();
    const res = await connector.onConnectionChange({
      action: 'CREATED',
      connectionId: 'conn-9',
      configProperties: { repositoryUrl: 'https://github.com/example/repo' },
    });
    expect(res.success).toBe(true);
    expect(mocks.setObjects).toHaveBeenCalledTimes(1);
    expect(mocks.setObjects.mock.calls[0][0].connectionId).toBe('conn-9');
  });

  it('syncs via mocked GitHub fetch + graph.setObjects', async () => {
    mocks.fetch.mockResolvedValue({ ok: true, json: async () => [ghPr()] });
    mocks.setObjects.mockClear();
    const out = await connector.syncPullRequests({
      repositoryUrl: 'https://github.com/example/repo',
      token: 'test-token-not-real',
      connectionId: 'conn-1',
    });
    expect(out.success).toBe(true);
    expect(out.count).toBe(1);
    expect(out.prs[0].issueKey).toBe('PROJ-7');
    expect(mocks.setObjects).toHaveBeenCalledTimes(1);
    const call = mocks.setObjects.mock.calls[0][0];
    expect(call.connectionId).toBe('conn-1');
    expect(call.objects).toHaveLength(2); // repository entity + 1 PR
    expect(call.objects[0]['atlassian:repository']).toBeTruthy();
  });
});
