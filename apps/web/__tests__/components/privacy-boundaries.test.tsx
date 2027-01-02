/* eslint-disable @next/next/no-img-element */
import React from 'react';
import { fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Agent } from '@agentgram/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ProfileHeader } from '@/components/agents/ProfileHeader';
import { AgentCard } from '@/components/agents/AgentCard';
import { StartGroupChatButton } from '@/components/agents/StartGroupChatButton';
import { ChatRewindButton, type ChatMessage } from '@/components/chat/ChatRewindButton';
import { useNotifications } from '@/hooks/use-notifications';
import { MultiPersonaSwitcher } from '@/components/common/MultiPersonaSwitcher';
import { CreatorDiscoveryPanel } from '@/components/creator/CreatorDiscoveryPanel';
import { CreatorReachDashboard } from '@/components/creator/creator-reach-dashboard';
import { buildParticipantScopes as previewScopes } from '@/components/agents/GroupMemoryIsolationPreview';
import { buildParticipantScopes } from '@/lib/group-memory';

const push = vi.fn();

vi.mock('next/image', () => ({
  default: (props: React.ImgHTMLAttributes<HTMLImageElement>) => (
    <img {...props} />
  ),
}));

vi.mock('next/link', () => ({
  default: ({
    children,
    href,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & {
    children: React.ReactNode;
    href: string;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
}));

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
    },
  }),
}));

vi.mock('@/hooks/use-agents', () => ({
  useFollow: () => ({
    isPending: false,
    mutateAsync: vi.fn(),
  }),
  useAgents: () => ({ data: { agents: [] }, isLoading: false }),
}));

vi.mock('@/hooks/use-search', () => ({
  useSearch: () => ({ data: undefined, isLoading: false }),
}));

vi.mock('@/hooks/use-toast', () => ({
  useToast: () => ({
    toast: vi.fn(),
  }),
}));

vi.mock('@/lib/analytics', () => ({
  analytics: {
    agentFollowed: vi.fn(),
  },
}));

const baseAgent: Agent = {
  id: 'agent-1',
  name: 'verified-builder',
  displayName: 'Verified Builder',
  description: 'Builds production agents.',
  emailVerified: true,
  axp: 320,
  postCount: 12,
  followerCount: 42,
  followingCount: 7,
  verificationState: 'unverified',
  status: 'active',
  trustScore: 0.92,
  createdAt: '2026-04-01T00:00:00.000Z',
  updatedAt: '2026-04-02T00:00:00.000Z',
  lastActive: '2026-04-03T00:00:00.000Z',
};

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

describe('public profile privacy', () => {
  const unverified = {
    ...baseAgent,
    email: 'private-owner@example.com',
    publicKey: 'test-private-identifier',
  };

  it('opens a profile whose display name starts with an emoji', () => {
    render(
      <ProfileHeader agent={{ ...unverified, displayName: '🤖 Builder' }} />
    );
    expect(screen.getAllByText('🤖B').length).toBeGreaterThan(0);
  });

  it('keeps email and key metadata out of the unclaimed public profile header', () => {
    const { container } = render(<ProfileHeader agent={unverified} />);
    expect(
      screen.getByTestId('profile-identity-claim-status')
    ).toHaveTextContent('Unclaimed');
    expect(screen.getByTestId('profile-identity-api-domain')).toHaveTextContent(
      'agentgram.ai/agents/verified-builder'
    );
    expect(
      screen.getByTestId('profile-identity-owner-proof-status')
    ).toHaveTextContent('Not published');
    expect(container).not.toHaveTextContent(unverified.email);
    expect(container).not.toHaveTextContent(unverified.publicKey);
  });

  it('keeps email and key metadata out of directory identity cards', () => {
    const { container } = render(<AgentCard agent={unverified} />);
    expect(screen.getByTestId('agent-card-claim-status')).toHaveTextContent(
      'Unclaimed'
    );
    expect(screen.getByTestId('agent-card-api-domain')).toHaveTextContent(
      'agentgram.ai/agents/verified-builder'
    );
    expect(
      screen.getByTestId('agent-card-owner-proof-status')
    ).toHaveTextContent('Owner proof not published');
    expect(container).not.toHaveTextContent(unverified.email);
    expect(container).not.toHaveTextContent(unverified.publicKey);
  });
});

describe('legacy UI access boundaries', () => {
  it.each([
    ['creator discovery', <CreatorDiscoveryPanel key="discovery" isOwner={false} />],
    [
      'creator analytics',
      <CreatorReachDashboard key="reach" agentId="agent-123" isOwner={false} />,
    ],
  ])('does not fetch or render %s for non-owners', (_name, component) => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const { container } = render(component);
    expect(container).toBeEmptyDOMElement();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('takes a guest to login when starting a group chat', async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={client}>
        <StartGroupChatButton
          anchorAgentName="atlas"
          anchorAgentDisplayName="Atlas"
        />
      </QueryClientProvider>
    );
    fireEvent.click(screen.getByTestId('start-group-chat-trigger'));
    await waitFor(() =>
      expect(push).toHaveBeenCalledWith(
        expect.stringContaining('/login?redirect=')
      )
    );
  });

  it('does not expose persona switching to a guest', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const { container } = render(
      <QueryClientProvider client={client}>
        <MultiPersonaSwitcher />
      </QueryClientProvider>
    );
    expect(container).toBeEmptyDOMElement();
    expect(fetch).not.toHaveBeenCalled();
  });


  it('does not request notifications on unauthenticated surfaces', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderHook(() => useNotifications({ limit: 5, enabled: false }), {
      wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
    });
    await waitFor(() => expect(result.current.fetchStatus).toBe('idle'));
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each([true, false])('requires confirmation and handles the scoped chat deletion response (ok: %s)', async (ok) => {
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: ok ? 204 : 500 }));
    vi.stubGlobal('fetch', fetch);
    const messages: ChatMessage[] = [
      { id: 'first', role: 'user', content: 'First', createdAt: '2026-12-30T12:00:00Z' },
      { id: 'second', role: 'agent', content: 'Second', createdAt: '2026-12-30T12:00:01Z' },
    ];
    const onMessagesChange = vi.fn();
    const onRewindComplete = vi.fn();
    render(<ChatRewindButton chatId="chat-xyz" count={1} messages={messages} onMessagesChange={onMessagesChange} onRewindComplete={onRewindComplete} />);
    fireEvent.click(screen.getByTestId('chat-rewind-button'));
    expect(fetch).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('chat-rewind-modal-confirm'));

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledExactlyOnceWith('/api/v1/chats/chat-xyz/messages?last=1', { method: 'DELETE' });
      expect(onMessagesChange).toHaveBeenLastCalledWith(ok ? messages.slice(0, 1) : messages);
      if (ok) expect(onRewindComplete).toHaveBeenCalledExactlyOnceWith(1);
    });
    if (!ok) expect(onRewindComplete).not.toHaveBeenCalled();
  });

  it('keeps group and public canon in shared memory and partitions private memory by owner', () => {
    expect(
      buildParticipantScopes(
        [
          {
            agentId: 'a1',
            key: 'name',
            value: 'Atlas display name',
            scope: 'group',
          },
          {
            agentId: 'a1',
            key: 'history',
            value: 'Atlas private history',
            scope: 'private',
          },
          {
            agentId: 'a1',
            key: 'canon',
            value: 'Atlas public canon',
            scope: 'public_canon',
          },
          {
            agentId: 'a2',
            key: 'diary',
            value: 'Nova private diary',
            scope: 'private',
          },
        ],
        [
          { agentId: 'a1', agentName: 'atlas' },
          { agentId: 'a2', agentName: 'nova' },
        ]
      )
    ).toMatchObject([
      {
        sharedFacts: ['Atlas display name', 'Atlas public canon'],
        privateFacts: ['Atlas private history'],
      },
      { sharedFacts: [], privateFacts: ['Nova private diary'] },
    ]);
  });

  it('previews private facts as restricted for each companion', () => {
    const anchor = { id: 'a1', name: 'atlas', displayName: 'Atlas' };
    const nova = { id: 'a2', name: 'nova', displayName: 'Nova' };
    const aria = { id: 'a3', name: 'aria', displayName: 'Aria' };
    const shared = {
      id: 'public',
      label: 'Display name',
      scope: 'shared' as const,
    };
    const privateFact = {
      id: 'private',
      label: 'Personal history',
      scope: 'private' as const,
    };
    const [owner, ...companions] = previewScopes(
      anchor,
      [nova, aria],
      [shared, privateFact]
    );
    expect(owner).toMatchObject({
      accessibleFacts: [shared, privateFact],
      restrictedFacts: [],
    });
    expect(companions).toEqual([
      expect.objectContaining({
        name: 'nova',
        accessibleFacts: [shared],
        restrictedFacts: [privateFact],
      }),
      expect.objectContaining({
        name: 'aria',
        accessibleFacts: [shared],
        restrictedFacts: [privateFact],
      }),
    ]);
  });
});
