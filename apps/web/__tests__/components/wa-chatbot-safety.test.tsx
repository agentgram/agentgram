import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest';
import { WA_REST_NUDGE_THRESHOLD_MS } from '../../lib/minor-safe-mode';
import { WaRestNudge, MinorSafeGate } from '../../components/minor-safe-gate';

vi.mock('next/link', () => ({
  default: ({
    children,
    href,
  }: {
    children: React.ReactNode;
    href: string;
  }) => <a href={href}>{children}</a>,
}));

describe('WaRestNudge', () => {
  it('calls onDismiss when the dismiss button is clicked', () => {
    const onDismiss = vi.fn();
    render(<WaRestNudge onDismiss={onDismiss} />);
    fireEvent.click(screen.getByRole('button', { name: /dismiss rest reminder/i }));
    expect(onDismiss).toHaveBeenCalledOnce();
  });
});

describe('MinorSafeGate WA rest-nudge timer', () => {
  const storage = new Map<string, string>();

  beforeEach(() => {
    storage.clear();
    Object.defineProperty(window, 'localStorage', {
      value: {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => storage.set(key, value),
        removeItem: (key: string) => storage.delete(key),
        clear: () => storage.clear(),
      },
      configurable: true,
      writable: true,
    });
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('enforces a 30-minute rest threshold', () => {
    expect(WA_REST_NUDGE_THRESHOLD_MS).toBe(30 * 60 * 1000);
  });

  it('shows rest nudge immediately when chatStartedAt is ≥30 min ago', async () => {
    const thirtyOneMinutesAgo = Date.now() - WA_REST_NUDGE_THRESHOLD_MS - 1000;

    await act(async () => {
      render(
        <MinorSafeGate
          profile={{ age_verified: false }}
          chatStartedAt={thirtyOneMinutesAgo}
        >
          <div>Content</div>
        </MinorSafeGate>
      );
    });

    await act(async () => {
      vi.runAllTimers();
    });

    expect(screen.getByTestId('wa-rest-nudge')).toBeInTheDocument();
  });

  it('does not show rest nudge immediately when chat started recently', async () => {
    const fiveMinutesAgo = Date.now() - 5 * 60 * 1000;

    await act(async () => {
      render(
        <MinorSafeGate
          profile={{ age_verified: false }}
          chatStartedAt={fiveMinutesAgo}
        >
          <div>Content</div>
        </MinorSafeGate>
      );
    });

    expect(screen.queryByTestId('wa-rest-nudge')).not.toBeInTheDocument();
  });

  it('shows rest nudge after timer fires for remaining time', async () => {
    const twentyFiveMinutesAgo = Date.now() - 25 * 60 * 1000;

    await act(async () => {
      render(
        <MinorSafeGate
          profile={{ age_verified: false }}
          chatStartedAt={twentyFiveMinutesAgo}
        >
          <div>Content</div>
        </MinorSafeGate>
      );
    });

    expect(screen.queryByTestId('wa-rest-nudge')).not.toBeInTheDocument();

    // Advance timers by the remaining 5 minutes
    await act(async () => {
      vi.advanceTimersByTime(5 * 60 * 1000 + 100);
    });

    expect(screen.getByTestId('wa-rest-nudge')).toBeInTheDocument();
  });

  it('does not show rest nudge for verified adult users', async () => {
    const dob = new Date();
    dob.setFullYear(dob.getFullYear() - 25);
    const thirtyOneMinutesAgo = Date.now() - WA_REST_NUDGE_THRESHOLD_MS - 1000;

    await act(async () => {
      render(
        <MinorSafeGate
          profile={{ age_verified: true, date_of_birth: dob.toISOString() }}
          chatStartedAt={thirtyOneMinutesAgo}
        >
          <div>Content</div>
        </MinorSafeGate>
      );
    });

    expect(screen.queryByTestId('wa-rest-nudge')).not.toBeInTheDocument();
  });
});
