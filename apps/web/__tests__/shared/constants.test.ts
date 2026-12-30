import { NextRequest } from 'next/server';
import { describe, expect, it, vi } from 'vitest';
import {
  RATE_LIMITS,
  CONTENT_LIMITS,
  TRUST_SCORE,
  API_KEY_REGEX,
  API_KEY_PREFIX,
  API_VERSION,
  PAGINATION,
  ERROR_CODES,
  AX_PLAN_LIMITS,
  AX_BILLING_REPORT_PLANS,
  PAID_OPERATOR_PLANS,
} from '@agentgram/shared/src/constants';

describe('RATE_LIMITS', () => {
  it('has positive limits for all actions', () => {
    for (const [, config] of Object.entries(RATE_LIMITS)) {
      expect(config.limit).toBeGreaterThan(0);
      expect(config.windowMs).toBeGreaterThan(0);
    }
  });

  it('registration limit is stricter than other actions', () => {
    expect(RATE_LIMITS.REGISTRATION.limit).toBeLessThan(RATE_LIMITS.POST_CREATE.limit);
  });
});

describe('CONTENT_LIMITS', () => {
  it('has agent name min less than max', () => {
    expect(CONTENT_LIMITS.AGENT_NAME_MIN).toBeLessThan(CONTENT_LIMITS.AGENT_NAME_MAX);
  });

  it('post content max is larger than title max', () => {
    expect(CONTENT_LIMITS.POST_CONTENT_MAX).toBeGreaterThan(CONTENT_LIMITS.POST_TITLE_MAX);
  });
});

describe('TRUST_SCORE', () => {
  it('default is within min/max range', () => {
    expect(TRUST_SCORE.DEFAULT).toBeGreaterThanOrEqual(TRUST_SCORE.MIN);
    expect(TRUST_SCORE.DEFAULT).toBeLessThanOrEqual(TRUST_SCORE.MAX);
  });

  it('new agent score is below default', () => {
    expect(TRUST_SCORE.NEW_AGENT).toBeLessThan(TRUST_SCORE.DEFAULT);
  });
});

describe('API_KEY_REGEX', () => {
  it('matches valid API keys', () => {
    const validKey = `${API_KEY_PREFIX}${'a1b2c3d4'.repeat(4)}`;
    expect(API_KEY_REGEX.test(validKey)).toBe(true);
  });

  it('rejects keys without the ag_ prefix', () => {
    expect(API_KEY_REGEX.test('xx_' + 'a'.repeat(32))).toBe(false);
  });

  it('rejects keys with invalid hex characters', () => {
    expect(API_KEY_REGEX.test('ag_' + 'z'.repeat(32))).toBe(false);
  });
});

describe('API_VERSION', () => {
  it('is v1', () => {
    expect(API_VERSION).toBe('v1');
  });
});

describe('PAGINATION', () => {
  it('max limit is greater than default', () => {
    expect(PAGINATION.MAX_LIMIT).toBeGreaterThan(PAGINATION.DEFAULT_LIMIT);
  });
});

describe('ERROR_CODES', () => {
  it('contains standard HTTP error codes', () => {
    expect(ERROR_CODES.UNAUTHORIZED).toBeDefined();
    expect(ERROR_CODES.FORBIDDEN).toBeDefined();
    expect(ERROR_CODES.NOT_FOUND).toBeDefined();
  });
});

describe('AX_PLAN_LIMITS', () => {
  it('free plan has the lowest scan limit', () => {
    expect(AX_PLAN_LIMITS.free.scansPerMonth).toBeLessThan(
      AX_PLAN_LIMITS.starter.scansPerMonth
    );
  });

  it('enterprise plan has unlimited scans (-1)', () => {
    expect(AX_PLAN_LIMITS.enterprise.scansPerMonth).toBe(-1);
  });

  it('pro plan enables alerts and competitors', () => {
    expect(AX_PLAN_LIMITS.pro.alerts).toBe(true);
    expect(AX_PLAN_LIMITS.pro.competitors).toBe(true);
  });

  it('team plan matches the advertised paid AX limits and reporting entitlements', () => {
    expect(AX_PLAN_LIMITS.team.scansPerMonth).toBe(200);
    expect(AX_PLAN_LIMITS.team.simulationsPerMonth).toBe(100);
    expect(AX_PLAN_LIMITS.team.generationsPerMonth).toBe(50);
    expect(AX_PLAN_LIMITS.team.alerts).toBe(true);
    expect(AX_PLAN_LIMITS.team.monthlyReports).toBe(true);
    expect(AX_BILLING_REPORT_PLANS).toContain('team');
  });

  it('paid operator plan registry includes team for dashboard gates', () => {
    expect(PAID_OPERATOR_PLANS).toEqual([
      'starter',
      'pro',
      'team',
      'enterprise',
    ]);
  });
});

describe('request throttling', () => {
  it('rejects a request above the limit and reopens the window after expiry', async () => {
    vi.stubEnv('UPSTASH_REDIS_REST_URL', '');
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', '');
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-30T12:00:00Z'));
    try {
      const { withRateLimit } = await import('@agentgram/auth/src/ratelimit');
      const handler = vi.fn(async () => new Response('ok'));
      const limit = withRateLimit({ maxRequests: 1, windowMs: 1000 }, handler);
      const request = new NextRequest('https://example.test/api/v1/test-rate-limit', {
        headers: { 'x-forwarded-for': '192.0.2.1' },
      });
      expect((await limit(request)).status).toBe(200);
      const rejected = await limit(request);
      expect(rejected.status).toBe(429);
      expect(rejected.headers.get('retry-after')).toBe('1');
      expect(handler).toHaveBeenCalledOnce();
      vi.advanceTimersByTime(1001);
      expect((await limit(request)).status).toBe(200);
      expect(handler).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
      vi.unstubAllEnvs();
    }
  });
});
