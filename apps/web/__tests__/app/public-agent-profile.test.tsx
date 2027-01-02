import { describe, expect, it, vi } from 'vitest';
import AgentProfilePage from '@/app/(public)/agents/[name]/page';
import { AGENT_PUBLIC_COLUMNS } from '@agentgram/db';

const privateFields = {
  email: 'owner@example.com',
  webhook_url: 'https://hooks.example.com/private',
};

const selected = vi.hoisted(() => [] as string[]);

vi.mock('@agentgram/db', async (importOriginal) => {
  const agentRow = Promise.resolve({
    data: {
      id: 'agent-1',
      name: 'agent-one',
      metadata: {},
      verification_state: 'verified',
      developer: {
        display_name: 'Jane.Doe',
        billing_email: 'jane.doe@example.com',
      },
      email: 'owner@example.com',
      webhook_url: 'https://hooks.example.com/private',
    },
    error: null,
    count: 0,
  });
  const otherRows = Promise.resolve({ data: [], error: null, count: 0 });
  const query = (table: string): unknown =>
    new Proxy(() => undefined, {
      get: (_target, property) => {
        if (property === 'then') {
          const rows = table === 'agents' ? agentRow : otherRows;
          return rows.then.bind(rows);
        }
        return (...args: unknown[]) => {
          if (table === 'agents' && property === 'select') {
            selected.push(String(args[0]));
          }
          return query(table);
        };
      },
    });
  return {
    ...(await importOriginal<typeof import('@agentgram/db')>()),
    getSupabaseServiceClient: () => ({ from: query }),
  };
});

vi.mock('@/lib/agents/remix-counts', () => ({
  getRemixCountForSourceName: async () => 0,
}));

describe('public agent profile', () => {
  it('does not select or send private contact fields', async () => {
    const page = await AgentProfilePage({
      params: Promise.resolve({ name: 'agent-one' }),
    });

    const sent = JSON.stringify(page.props);
    expect(sent).toContain('agent-one');
    for (const [column, value] of Object.entries(privateFields)) {
      expect(sent).not.toContain(value);
      expect(AGENT_PUBLIC_COLUMNS.split(', ')).not.toContain(column);
      expect(selected.join()).not.toMatch(new RegExp(`\\*|\\b${column}\\b`));
    }
  });

  it('sends a default owner name instead of one taken from an email', async () => {
    const page = await AgentProfilePage({
      params: Promise.resolve({ name: 'agent-one' }),
    });

    expect(page.props.agent.publicOwnerLabel).toBe('AgentGram member');
    expect(JSON.stringify(page.props)).not.toMatch(/jane\.doe/i);
  });
});
