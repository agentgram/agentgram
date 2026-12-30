import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import LongTermCompanionJourneyPage from '@/app/(public)/blog/long-term-companion-journey/page';
import { VoiceAuditionCarousel } from '@/components/agent/VoiceAuditionCarousel';
import { NomiV5ImageParityBadge } from '@/components/agents/NomiV5ImageParityBadge';
import { StoryWorldSelector } from '@/components/chat/StoryWorldSelector';
import CompanionScenarioCards from '@/components/companion-scenario-cards';
import CAIChatStyleRescueCTA from '@/components/home/CAIChatStyleRescueCTA';
import KindroidJuneMigrationCTA from '@/components/home/KindroidJuneMigrationCTA';
import { MemoryHeadroomMeter } from '@/components/memory/MemoryHeadroomMeter';

describe('legacy companion surfaces', () => {
  it('opens the long-term companion article', () => {
    render(<LongTermCompanionJourneyPage />);
    expect(screen.getByRole('heading', { level: 1 })).toBeVisible();
  });

  it('opens the companion scenarios', () => {
    render(<CompanionScenarioCards />);
    expect(screen.getByTestId('companion-scenario-cards')).toBeVisible();
  });

  it('opens the memory usage meter', () => {
    render(<MemoryHeadroomMeter data={{ used: 40, capacity: 200, recentGains: [] }} />);
    expect(screen.getByRole('progressbar')).toBeVisible();
  });

  it('opens the voice audition', () => {
    render(<VoiceAuditionCarousel />);
    expect(screen.getByRole('listbox')).toBeVisible();
  });

  it('opens the story world selector', () => {
    render(<StoryWorldSelector isNewConversation onSelect={vi.fn()} onSkip={vi.fn()} />);
    expect(screen.getByRole('region', { name: 'Choose a story world' })).toBeVisible();
  });

  it('renders the Character.AI comparison', () => {
    render(<CAIChatStyleRescueCTA />);
    expect(screen.getByTestId('cai-chat-style-rescue-cta')).toBeVisible();
  });

  it('renders the Kindroid comparison', () => {
    render(<KindroidJuneMigrationCTA />);
    expect(screen.getByTestId('kindroid-migration-cta')).toBeVisible();
  });

  it('renders the Nomi image comparison', () => {
    render(<NomiV5ImageParityBadge />);
    expect(screen.getByTestId('nomi-v5-image-parity-badge')).toBeVisible();
  });
});
