import { describe, expect, it, vi } from 'vitest';

vi.mock('@forge/api', () => ({
  route: (s, ...v) => s.reduce((a, x, i) => a + x + (v[i - 1] ?? ''), ''),
  default: {
    asUser: () => ({
      requestTeamworkGraph: async () => ({ json: async () => ({ data: { customQuery: { edges: [] } } }) }),
    }),
  },
}));

const { extractTwgChildKeys, SHIPCHECK_QUERY_KEY } = await import('../src/twg/spike-read.js');

describe('extractTwgChildKeys', () => {
  it('extracts child keys from list column, deduped', () => {
    const json = {
      data: {
        customQuery: {
          edges: [
            {
              node: {
                columns: [
                  {
                    key: 'children',
                    value: {
                      nodes: [
                        { data: { key: 'MSD-6' } },
                        { data: { key: 'MSD-19' } },
                        { data: { key: 'MSD-6' } },
                        { data: {} },
                      ],
                    },
                  },
                ],
              },
            },
          ],
        },
      },
    };
    expect(extractTwgChildKeys(json)).toEqual(['MSD-6', 'MSD-19']);
  });

  it('returns [] for empty/malformed payloads', () => {
    expect(extractTwgChildKeys(null)).toEqual([]);
    expect(extractTwgChildKeys({})).toEqual([]);
    expect(extractTwgChildKeys({ data: { customQuery: { edges: [] } } })).toEqual([]);
  });

  it('registered query key is set', () => {
    expect(SHIPCHECK_QUERY_KEY).toBe('017c81cb-47b2-428d-aa84-def07084d49c');
  });
});
