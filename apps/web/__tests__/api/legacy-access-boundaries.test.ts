import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as readAudit } from '@/app/api/v1/agents/me/memory-audit/route';
import { GET as readRetrieval } from '@/app/api/v1/agents/me/memories/[id]/retrieval-basis/route';
import { PATCH as changePriority } from '@/app/api/v1/agents/me/memories/[id]/deprioritize/route';
import { PUT as writeDiary } from '@/app/api/v1/developers/me/agent-diary/route';
import { PUT as writeLorebook } from '@/app/api/v1/developers/me/agent-lorebook/route';
import { PUT as writeTrust } from '@/app/api/v1/developers/me/agent-memory-trust/route';
import { POST as writeMemory } from '@/app/api/v1/developers/me/agent-memories/route';
import {
  DELETE as deleteMemory,
  PATCH as updateMemory,
} from '@/app/api/v1/developers/me/agent-memories/[id]/route';
import { GET as readControls } from '@/app/api/v1/developers/me/proactive-controls/route';
import { GET as readStory } from '@/app/api/v1/sessions/last-story/route';
import { GET as readHealth } from '@/app/api/v1/user/companion-health/route';
import { GET as readContext } from '@/app/api/v1/user/return-context/route';

const { from, getUser } = vi.hoisted(() => ({
  from: vi.fn(),
  getUser: vi.fn(),
}));
vi.mock('@agentgram/db', () => ({
  getSupabaseServiceClient: () => ({ from }),
}));
vi.mock('@/lib/auth/developer', () => ({
  withDeveloperAuth: (handler: unknown) => handler,
}));
vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({ auth: { getUser } }),
}));

const developer = 'dev-1';
const agent = 'agent-1';
const memory = 'memory-1';
const memories = '/developers/me/agent-memories';
const memoryPath = `${memories}/${memory}`;
const priority = `/agents/me/memories/${memory}/deprioritize`;
const audit = '/agents/me/memory-audit';
const health = '/user/companion-health';
const params = { params: Promise.resolve({ id: memory }) };
const value = {
  agentId: agent,
  key: 'note',
  value: 'test note',
  category: 'profile_fact',
};

function request(
  path: string,
  options: { developerId?: string; method?: string; data?: object } = {}
) {
  const { developerId, method = 'GET', data } = options;
  const headers = new Headers();
  if (developerId) headers.set('x-developer-id', developerId);
  if (data) headers.set('content-type', 'application/json');
  return new NextRequest(`https://example.test/api/v1${path}`, {
    method,
    headers,
    body: data ? JSON.stringify(data) : undefined,
  });
}

function mockAgent(owner: string | null) {
  const single = vi
    .fn()
    .mockResolvedValue(
      owner
        ? { data: { id: agent, developer_id: owner }, error: null }
        : { data: null, error: { code: 'PGRST116' } }
    );
  const eq = vi
    .fn()
    .mockReturnValue({ eq: vi.fn().mockReturnValue({ single }), single });
  from.mockReturnValueOnce({ select: vi.fn().mockReturnValue({ eq }) });
  return eq;
}

describe('legacy API access boundaries', () => {
  beforeEach(() => {
    from.mockReset();
    getUser.mockReset();
  });

  it.each([
    [
      'diary',
      () =>
        writeDiary(
          request('/developers/me/agent-diary', {
            method: 'PUT',
            data: { agentId: agent, entries: [] },
          })
        ),
    ],
    [
      'lorebook',
      () =>
        writeLorebook(
          request('/developers/me/agent-lorebook', {
            method: 'PUT',
            data: {
              agentId: agent,
              lorebook: { people: [], places: [], rules: [] },
            },
          })
        ),
    ],
    [
      'proactive controls',
      () => readControls(request('/developers/me/proactive-controls')),
    ],
    ['memory audit', () => readAudit(request(`${audit}?agentId=${agent}`))],
    [
      'memory retrieval',
      () =>
        readRetrieval(
          request(`/agents/me/memories/${memory}/retrieval-basis`),
          params
        ),
    ],
    [
      'memory priority',
      () =>
        changePriority(
          request(priority, {
            method: 'PATCH',
            data: { agentId: agent, deprioritized: true },
          }),
          params
        ),
    ],
    [
      'companion health',
      () => readHealth(request(`${health}?agentId=${agent}`)),
    ],
    ['last story', () => readStory(request('/sessions/last-story'))],
  ] satisfies Array<[string, () => Promise<Response>]>)(
    'rejects %s without a developer session',
    async (_name, run) => {
      const response = await run();
      expect(response.status).toBe(401);
      expect(await response.json()).toMatchObject({
        success: false,
        error: { code: 'UNAUTHORIZED' },
      });
      expect(from).not.toHaveBeenCalled();
    }
  );

  it('rejects return context without a user session', async () => {
    getUser.mockResolvedValue({ data: { user: null } });
    const response = await readContext(request('/user/return-context'));
    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({ success: false });
  });

  it.each([
    [
      'companion health',
      () =>
        readHealth(
          request(`${health}?agentId=${agent}`, { developerId: developer })
        ),
    ],
    [
      'memory write',
      () =>
        writeMemory(
          request(memories, {
            developerId: developer,
            method: 'POST',
            data: value,
          })
        ),
    ],
    [
      'memory trust update',
      () =>
        writeTrust(
          request('/developers/me/agent-memory-trust', {
            developerId: developer,
            method: 'PUT',
            data: {
              agentId: agent,
              displayName: 'Sage Ops',
              description: 'Keeps test notes.',
            },
          })
        ),
    ],
    [
      'memory priority update',
      () =>
        changePriority(
          request(priority, {
            developerId: developer,
            method: 'PATCH',
            data: { agentId: agent, deprioritized: true },
          }),
          params
        ),
    ],
  ] satisfies Array<[string, () => Promise<Response>]>)(
    'rejects %s for another developer’s agent',
    async (_name, run) => {
      mockAgent('dev-other');
      const response = await run();
      expect(response.status).toBe(403);
      expect(await response.json()).toMatchObject({
        success: false,
        error: { code: 'FORBIDDEN' },
      });
      expect(from).toHaveBeenCalledExactlyOnceWith('agents');
    }
  );

  it('filters memory audit by both agent and developer before returning any records', async () => {
    const idFilter = mockAgent(null);
    const response = await readAudit(
      request(`${audit}?agentId=${agent}`, { developerId: developer })
    );
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({
      error: { code: 'FORBIDDEN' },
    });
    expect(idFilter).toHaveBeenCalledWith('id', agent);
    expect(idFilter.mock.results[0].value.eq).toHaveBeenCalledWith(
      'developer_id',
      developer
    );
    expect(from).toHaveBeenCalledExactlyOnceWith('agents');
  });

  it.each([
    [
      'update',
      () =>
        updateMemory(
          request(memoryPath, {
            developerId: developer,
            method: 'PATCH',
            data: value,
          }),
          params
        ),
    ],
    [
      'priority update',
      () =>
        changePriority(
          request(priority, {
            developerId: developer,
            method: 'PATCH',
            data: { agentId: agent, deprioritized: true },
          }),
          params
        ),
    ],
  ] satisfies Array<[string, () => Promise<Response>]>)(
    'scopes a memory %s to the owned agent',
    async (_name, run) => {
      mockAgent(developer);
      const single = vi
        .fn()
        .mockResolvedValue({ data: null, error: { message: 'No rows' } });
      const agentFilter = vi
        .fn()
        .mockReturnValue({ select: () => ({ single }) });
      const idFilter = vi.fn().mockReturnValue({ eq: agentFilter });
      const update = vi.fn().mockReturnValue({ eq: idFilter });
      from.mockReturnValueOnce({ update });
      const response = await run();
      expect(idFilter).toHaveBeenCalledWith('id', memory);
      expect(agentFilter).toHaveBeenCalledWith('agent_id', agent);
      expect(single).toHaveBeenCalledOnce();
      expect(response.status).toBe(404);
      expect(await response.json()).toMatchObject({
        error: { code: 'NOT_FOUND' },
      });
    }
  );

  it('deletes memory only through matching memory and owned agent IDs', async () => {
    mockAgent(developer);
    const agentFilter = vi.fn().mockResolvedValue({ error: null });
    const idFilter = vi.fn().mockReturnValue({ eq: agentFilter });
    const remove = vi.fn().mockReturnValue({ eq: idFilter });
    from.mockReturnValueOnce({ delete: remove });
    const response = await deleteMemory(
      request(`${memoryPath}?agentId=${agent}`, {
        developerId: developer,
        method: 'DELETE',
      }),
      params
    );
    expect(response.status).toBe(204);
    expect(idFilter).toHaveBeenCalledExactlyOnceWith('id', memory);
    expect(agentFilter).toHaveBeenCalledExactlyOnceWith('agent_id', agent);
  });
});
