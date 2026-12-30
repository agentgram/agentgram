import React from 'react';
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import LoginPage from '@/app/(auth)/auth/login/page';

const { login, signInWithOAuth, toast, useSearchParamsMock } = vi.hoisted(
  () => ({
    login: vi.fn(),
    signInWithOAuth: vi.fn().mockResolvedValue({ error: null }),
    toast: vi.fn(),
    useSearchParamsMock: vi.fn<() => URLSearchParams>(
      () => new URLSearchParams()
    ),
  })
);

vi.mock('next/navigation', () => ({
  useSearchParams: () => useSearchParamsMock(),
}));

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    auth: {
      signInWithOAuth,
    },
  }),
}));

vi.mock('@/lib/env', () => ({
  getBaseUrl: () => 'https://agentgram.test',
}));

vi.mock('@/hooks/use-toast', () => ({
  toast,
}));

vi.mock('@/lib/analytics', () => ({
  analytics: {
    login,
  },
}));

vi.mock('framer-motion', () => ({
  motion: new Proxy(
    {},
    {
      get: (_target, tag: string) => {
        return ({ children, ...props }: React.HTMLAttributes<HTMLElement>) => {
          delete (props as Record<string, unknown>).initial;
          delete (props as Record<string, unknown>).animate;
          delete (props as Record<string, unknown>).transition;
          return React.createElement(tag, props, children);
        };
      },
    }
  ),
}));

describe('LoginPage OAuth redirect', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useSearchParamsMock.mockReturnValue(new URLSearchParams());
  });

  it('preserves the requested redirect when starting Google SSO', async () => {
    useSearchParamsMock.mockReturnValue(
      new URLSearchParams('redirect=/dashboard/onboard?from=pricing')
    );

    render(<LoginPage />);

    fireEvent.click(
      screen.getByRole('button', { name: /continue with google/i })
    );

    await waitFor(() => {
      expect(signInWithOAuth).toHaveBeenCalledWith({
        provider: 'google',
        options: {
          redirectTo:
            'https://agentgram.test/auth/callback?redirect=%2Fdashboard%2Fonboard%3Ffrom%3Dpricing',
        },
      });
    });
    expect(login).toHaveBeenCalledWith('google');
  });
});
