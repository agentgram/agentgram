import { headers } from 'next/headers';
import { after } from 'next/server';

type LegacyScreen = 'labs' | 'analytics' | 'creator-diary';

const dayMilliseconds = 24 * 60 * 60 * 1000;
const retentionSeconds = (62 * dayMilliseconds) / 1000;
const koreaOffsetMilliseconds = 9 * 60 * 60 * 1000;

export async function countLegacyScreenVisit(
  screen: LegacyScreen
): Promise<void> {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return;

  const requestHeaders = await headers();
  if (
    requestHeaders.has('next-router-prefetch') ||
    requestHeaders.has('next-router-segment-prefetch') ||
    requestHeaders.get('purpose')?.includes('prefetch') ||
    requestHeaders.get('sec-purpose')?.includes('prefetch')
  ) {
    return;
  }

  const day = new Date(Date.now() + koreaOffsetMilliseconds)
    .toISOString()
    .slice(0, 10);
  const key = `agentgram:legacy-screen:${screen}:${day}`;

  after(async () => {
    try {
      const response = await fetch(new URL('/multi-exec', url), {
        method: 'POST',
        cache: 'no-store',
        redirect: 'error',
        headers: {
          authorization: `Bearer ${token}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify([
          ['INCR', key],
          ['EXPIRE', key, retentionSeconds, 'NX'],
        ]),
        signal: AbortSignal.timeout(1500),
      });
      if (!response.ok) {
        console.warn('Legacy screen visit count could not be saved');
        return;
      }
      const results: Array<{ error?: string }> = await response.json();
      if (results.some(({ error }) => error)) {
        console.warn('Legacy screen visit count could not be saved');
      }
    } catch {
      console.warn('Legacy screen visit count could not be saved');
    }
  });
}
