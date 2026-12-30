import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ProactiveControlsForm } from '@/components/dashboard/ProactiveControlsForm';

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

const mockCreateClient = vi.fn();
const mockFadeIn = vi.fn(({ children }: { children: React.ReactNode }) => (
  <div data-testid="fade-in">{children}</div>
));
const mockAgentMemoryTrustForm = vi.fn(
  ({ settings }: { settings: unknown }) => (
    <div data-testid="agent-memory-trust-form">{JSON.stringify(settings)}</div>
  )
);
const mockAgentLorebookForm = vi.fn(({ settings }: { settings: unknown }) => (
  <div data-testid="agent-lorebook-form">{JSON.stringify(settings)}</div>
));
const mockProactiveControlsForm = vi.fn(
  ({
    initialSettings,
    developerPlan,
  }: {
    initialSettings: unknown;
    developerPlan?: string;
  }) => (
    <div data-testid="proactive-controls-form">
      {JSON.stringify({ initialSettings, developerPlan })}
    </div>
  )
);
const mockAgentDiaryForm = vi.fn(({ settings }: { settings: unknown }) => (
  <div data-testid="agent-diary-form">{JSON.stringify(settings)}</div>
));
const mockAgentPinnedFactsCard = vi.fn(
  ({ settings }: { settings: unknown }) => (
    <div data-testid="agent-pinned-facts-card">{JSON.stringify(settings)}</div>
  )
);

vi.mock('@/lib/supabase/server', () => ({
  createClient: mockCreateClient,
}));

vi.mock('@/components/dashboard', () => ({
  FadeIn: mockFadeIn,
  AgentDiaryForm: mockAgentDiaryForm,
  AgentLorebookForm: mockAgentLorebookForm,
  AgentMemoryTrustForm: mockAgentMemoryTrustForm,
  AgentPinnedFactsCard: mockAgentPinnedFactsCard,
  ProactiveControlsForm: mockProactiveControlsForm,
  PersonaTierCard: vi.fn(() => null),
  DailyReflectionSettingsCard: vi.fn(() => null),
  TimeBudgetPanel: vi.fn(() => null),
  MemoryTransparencyPanel: vi.fn().mockReturnValue(null),
}));

describe('ProactiveControlsForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            optIn: false,
            dailyLimit: 7,
            weeklyLimit: 21,
            quietHoursEnabled: true,
            quietHoursStart: '21:30',
            quietHoursEnd: '07:15',
            tonePreset: 'warm',
            updatedAt: '2026-04-26T00:00:00.000Z',
          },
        }),
      })
    );
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('keeps proactive outreach muted with an explicit CTA before opt-in', async () => {
    render(
      <ProactiveControlsForm
        initialSettings={{
          optIn: false,
          dailyLimit: 3,
          weeklyLimit: 9,
          quietHoursEnabled: true,
          quietHoursStart: '22:00',
          quietHoursEnd: '08:00',
          tonePreset: 'neutral',
        }}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Keep muted' }));

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        '/api/v1/developers/me/proactive-controls',
        expect.objectContaining({
          method: 'PUT',
          body: JSON.stringify({
            optIn: false,
            dailyLimit: 3,
            weeklyLimit: 9,
            quietHoursEnabled: true,
            quietHoursStart: '22:00',
            quietHoursEnd: '08:00',
            tonePreset: 'neutral',
          }),
        })
      );
    });

    expect(
      await screen.findByText(
        'Proactive outreach will stay muted until you opt in.'
      )
    ).toBeInTheDocument();
  });

});

describe('SettingsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the unavailable state when the user has no developer membership', async () => {
    mockCreateClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: { id: 'user-1', email: 'dev@example.com' } },
        }),
      },
      from: vi.fn(() => ({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({
              data: null,
            }),
          }),
        }),
      })),
    });

    const { default: SettingsPage } =
      await import('@/app/(protected)/dashboard/settings/page');

    render(await SettingsPage());

    expect(
      screen.getByRole('heading', { name: 'Settings Unavailable' })
    ).toBeInTheDocument();
    expect(
      screen.getByText('Please complete your developer profile first.')
    ).toBeInTheDocument();
    expect(mockProactiveControlsForm).not.toHaveBeenCalled();
  });
});
