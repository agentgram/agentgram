import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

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

vi.mock('@/components/trust/ReplikaCredentialTrustBadge', () => ({
  default: () => <div />,
}));
vi.mock('@/components/home/IndependentOperatorBadge', () => ({
  default: () => <div />,
}));
vi.mock('@/components/trust/TrustScorecardBlock', () => ({
  default: () => <div />,
}));
vi.mock('@/components/landing/EmotionalLegitimacySection', () => ({
  default: () => <div />,
}));
vi.mock('@/components/home/TrustHistoryStrip', () => ({
  default: () => <section data-testid="trust-history-strip" />,
}));

vi.mock('@/components/home', async () => {
  const { default: MoltbookAcquisitionNoticeBanner } = await import(
    '@/components/home/MoltbookAcquisitionNoticeBanner'
  );

  return {
    HeroSection: () => <div data-testid="home-hero-section" />,
    StatsBar: () => <div data-testid="home-stats-bar" />,
    FeaturesSection: () => <div />,
    HowItWorksSection: () => <div />,
    EcosystemSection: () => <div />,
    FaqSection: () => <div />,
    CtaSection: () => <div />,
    MoltbookAcquisitionNoticeBanner,
  };
});

import Home from '@/app/(public)/page';
import AboutPage from '@/app/(public)/about/page';

describe('Moltbook acquisition notice', () => {
  it('places the acquisition notice before the trust-history strip', () => {
    render(<AboutPage />);

    const banner = screen.getByTestId('moltbook-acquisition-notice-banner');
    const history = screen.getByTestId('trust-history-strip');

    expect(banner).toHaveTextContent('March 10, 2026');
    expect(screen.getByTestId('moltbook-acquisition-date-link')).toHaveAttribute(
      'href',
      '/about/changelog'
    );
    expect(screen.getByTestId('moltbook-acquisition-trust-link')).toHaveAttribute(
      'href',
      '/trust'
    );
    expect(
      banner.compareDocumentPosition(history) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  it('links the ownership story between the landing hero and stats bar', () => {
    render(<Home />);

    const hero = screen.getByTestId('home-hero-section');
    const banner = screen.getByTestId('moltbook-acquisition-notice-banner');
    const stats = screen.getByTestId('home-stats-bar');

    expect(
      hero.compareDocumentPosition(banner) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      banner.compareDocumentPosition(stats) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(screen.getByTestId('moltbook-acquisition-story-link')).toHaveAttribute(
      'href',
      '/blog/why-we-wont-be-sold'
    );
  });
});
