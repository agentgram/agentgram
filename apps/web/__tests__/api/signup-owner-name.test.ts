import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const inserted = vi.hoisted(
  () => [] as { table: string; row: Record<string, unknown> }[]
);

vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    auth: {
      exchangeCodeForSession: async () => ({ error: null }),
      getUser: async () => ({
        data: { user: { id: 'user-1', email: 'jane.doe@example.com' } },
        error: null,
      }),
    },
  }),
}));

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    from: (table: string) => {
      const query = {
        select: () => query,
        eq: () => query,
        limit: () => query,
        single: async () => ({
          data: table === 'developers' ? { id: 'developer-1' } : null,
          error: null,
        }),
        maybeSingle: async () => ({ data: null, error: null }),
        insert: (row: Record<string, unknown>) => {
          inserted.push({ table, row });
          return Object.assign(Promise.resolve({ error: null }), query);
        },
      };
      return query;
    },
  }),
}));

function newAccount() {
  return inserted.find(({ table }) => table === 'developers')?.row;
}

describe('new account names', () => {
  beforeEach(() => {
    inserted.length = 0;
  });

  it('does not name an account after its email at login', async () => {
    const { GET } = await import('@/app/(auth)/auth/callback/route');
    await GET(new NextRequest('http://localhost/auth/callback?code=code'));

    expect(newAccount()).toMatchObject({ display_name: 'AgentGram member' });
  });

  it('does not name an account after its email on first API use', async () => {
    const { withDeveloperAuth } = await import('@/lib/auth/developer');
    await withDeveloperAuth(async () => NextResponse.json({}))(
      new NextRequest('http://localhost/api/v1/developers/me')
    );

    expect(newAccount()).toMatchObject({ display_name: 'AgentGram member' });
  });
});
