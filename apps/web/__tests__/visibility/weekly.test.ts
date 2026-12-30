import { describe, expect, it } from 'vitest';
import { nextStepFor, type StepInput } from '@/lib/visibility/next-step';
import {
  compareWeeks,
  shiftWeek,
  type WeeklyMeasurement,
  type WeeklySample,
} from '@/lib/visibility/weekly';

const answers = (
  mentioned: number,
  change: Partial<WeeklySample> = {},
  total = 5
): WeeklySample[] =>
  Array.from({ length: total }, (_, index) => ({
    question: 0,
    model: 'model-a',
    channel: 'knowledge',
    repeat: index + 1,
    answer: 'answer',
    mentioned: index < mentioned,
    recommended: false,
    ownCited: false,
    grounded: false,
    competitors: [{ name: 'Rival', mentioned: index < 2, recommended: false }],
    citations: [],
    ...change,
  }));
const week = (
  samples: WeeklySample[],
  change: Partial<WeeklyMeasurement> = {}
): WeeklyMeasurement => ({
  panel: 'panel-1',
  method: 'weekly-v1',
  samples,
  ...change,
});

describe('weekly comparison', () => {
  it('reports percentage points over valid answers under identical conditions', () => {
    const [channel] = compareWeeks(week(answers(3)), week(answers(1, {}, 4)));
    expect(channel.comparability).toBe('compared');
    expect(channel.total.mentions).toEqual({
      current: { count: 3, total: 5 },
      previous: { count: 1, total: 4 },
      change: 35,
    });
    expect(channel.competitors[0].mentions.change).toBe(-10);
    expect(channel.total.ownCitations).toEqual({
      current: null,
      previous: null,
      change: null,
    });
  });

  it('leaves the change blank without a previous week', () => {
    const [channel] = compareWeeks(week(answers(3)), null);
    expect(channel.comparability).toBe('no_previous');
    expect(channel.total.mentions.change).toBeNull();
  });

  it('leaves every change blank when the panel or method changed', () => {
    for (const change of [{ panel: 'panel-2' }, { method: 'weekly-v2' }]) {
      const [channel] = compareWeeks(
        week(answers(3)),
        week(answers(1), change)
      );
      expect(channel.comparability).toBe('conditions_changed');
      expect(channel.total.mentions.previous).not.toBeNull();
      for (const row of [
        channel.total,
        ...channel.models,
        ...channel.questions,
      ])
        expect(row.mentions.change).toBeNull();
      expect(channel.questions[0].mentions.previous).toBeNull();
      expect(channel.competitors[0].mentions.change).toBeNull();
    }
  });

  it('compares only the model that answered in both weeks', () => {
    const [channel] = compareWeeks(
      week([...answers(3), ...answers(5, { model: 'model-b' })]),
      week(answers(1))
    );
    expect(channel.comparability).toBe('conditions_changed');
    expect(channel.total.mentions.change).toBeNull();
    expect(
      channel.models.map((row) => [row.model, row.mentions.change])
    ).toEqual([
      ['model-a', 40],
      ['model-b', null],
    ]);
  });

  it('keeps live search apart from model knowledge', () => {
    const live = answers(5, {
      channel: 'web',
      grounded: true,
      ownCited: true,
    });
    const channels = compareWeeks(
      week([...answers(0), ...live]),
      week(answers(0))
    );
    expect(channels.map((item) => item.channel)).toEqual(['knowledge', 'web']);
    expect(channels[0].comparability).toBe('compared');
    expect(channels[1].comparability).toBe('no_previous');
    expect(channels[1].total.ownCitations.current).toEqual({
      count: 5,
      total: 5,
    });
  });

  it('moves by whole weeks across a year end', () => {
    expect(shiftWeek('2026-12-28', 1)).toBe('2027-01-04');
    expect(shiftWeek('2027-01-04', -1)).toBe('2026-12-28');
  });
});

describe('next step', () => {
  const measured: StepInput = {
    channel: 'knowledge',
    samples: 10,
    mentions: 6,
    recommendations: 6,
    groundedSamples: 0,
    ownCitations: 0,
    questions: [
      { text: 'first', samples: 5, mentions: 5 },
      { text: 'second', samples: 5, mentions: 1 },
    ],
  };

  it('follows the measured gap', () => {
    const cases: [Partial<StepInput>, string | undefined][] = [
      [{ mentions: 0, recommendations: 0 }, 'access'],
      [{ channel: 'web', groundedSamples: 10 }, 'citation'],
      [{ recommendations: 2 }, 'recommend'],
      [{ channel: 'web', groundedSamples: 10, ownCitations: 3 }, 'verify'],
      [{}, undefined],
      [{ samples: 4, mentions: 0 }, undefined],
    ];
    for (const [change, kind] of cases)
      expect(nextStepFor([{ ...measured, ...change }], 'US')?.kind).toBe(kind);
    expect(
      nextStepFor(
        [
          {
            ...measured,
            questions: [
              { text: 'first', samples: 5, mentions: 5 },
              { text: 'second', samples: 5, mentions: 0 },
            ],
          },
        ],
        'US'
      )
    ).toMatchObject({ kind: 'facts', question: 'second', count: 0, total: 5 });
  });

  it('prefers live search and links evidence for the market', () => {
    const step = nextStepFor(
      [
        measured,
        { ...measured, channel: 'web', mentions: 0, groundedSamples: 10 },
      ],
      'KR'
    );
    expect(step?.kind).toBe('access');
    expect(step?.evidence.some(({ url }) => url.includes('naver'))).toBe(true);
  });
});
