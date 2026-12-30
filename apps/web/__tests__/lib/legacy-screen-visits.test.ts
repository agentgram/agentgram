import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { countLegacyScreenVisit } from '@/lib/legacy-screen-visits';

const { after, headers } = vi.hoisted(() => ({
  after: vi.fn<(callback: () => Promise<void>) => void>(),
  headers: vi.fn<() => Promise<Headers>>(),
}));

vi.mock('next/headers', () => ({ headers }));
vi.mock('next/server', () => ({ after }));

beforeEach(() => {
  after.mockClear();
  headers.mockResolvedValue(new Headers());
  vi.stubEnv('UPSTASH_REDIS_REST_URL', 'https://counter.example.test');
  vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', 'test-token');
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('legacy screen visit counts', () => {
  it('sends only the screen name and Korean calendar date with an expiry', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-30T15:00:00Z'));
    headers.mockResolvedValue(
      new Headers({ cookie: 'test-cookie', 'x-user-id': 'test-user' })
    );
    const fetch = vi
      .fn()
      .mockResolvedValue(Response.json([{ result: 1 }, { result: 1 }]));
    vi.stubGlobal('fetch', fetch);

    await countLegacyScreenVisit('creator-diary');
    expect(fetch).not.toHaveBeenCalled();
    expect(after).toHaveBeenCalledOnce();
    await after.mock.calls[0][0]();

    const key = 'agentgram:legacy-screen:creator-diary:2026-12-31';
    expect(fetch).toHaveBeenCalledExactlyOnceWith(
      new URL('https://counter.example.test/multi-exec'),
      {
        method: 'POST',
        cache: 'no-store',
        redirect: 'error',
        headers: {
          authorization: 'Bearer test-token',
          'content-type': 'application/json',
        },
        body: JSON.stringify([
          ['INCR', key],
          ['EXPIRE', key, 5356800, 'NX'],
        ]),
        signal: expect.any(AbortSignal),
      }
    );
  });

  it.each([
    'next-router-prefetch',
    'next-router-segment-prefetch',
    'purpose',
    'sec-purpose',
  ])('does not count a %s prefetch', async (name) => {
    headers.mockResolvedValue(new Headers({ [name]: 'prefetch' }));
    await countLegacyScreenVisit('labs');
    expect(after).not.toHaveBeenCalled();
  });

  it('leaves the page alone without a counter token', async () => {
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', '');
    await countLegacyScreenVisit('analytics');
    expect(after).not.toHaveBeenCalled();
  });
});
