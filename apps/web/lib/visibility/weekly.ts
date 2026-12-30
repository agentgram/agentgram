import type { ReportChannel, Citation } from './result';
import type { StepCounts } from './next-step';

export type WeeklySample = {
  question: number;
  model: string;
  channel: ReportChannel;
  repeat: number;
  answer: string;
  mentioned: boolean;
  recommended: boolean;
  ownCited: boolean;
  grounded: boolean;
  competitors: {
    prompted?: boolean;
    name: string;
    mentioned: boolean;
    recommended: boolean;
  }[];
  citations: Citation[];
};
export type WeeklyMeasurement = {
  // The immutable panel row and the measurement version identify the conditions.
  panel: string;
  method: string;
  samples: WeeklySample[];
};
export type Fraction = { count: number; total: number };
export type Compared = {
  current: Fraction | null;
  previous: Fraction | null;
  // Percentage points, only between identical conditions.
  change: number | null;
};
export type ComparedMetrics = Record<
  'mentions' | 'recommendations' | 'ownCitations',
  Compared
>;
export type Comparability = 'compared' | 'no_previous' | 'conditions_changed';
export type WeeklyChannel = {
  channel: ReportChannel;
  comparability: Comparability;
  counts: StepCounts;
  total: ComparedMetrics;
  questions: (ComparedMetrics & { question: number })[];
  models: (ComparedMetrics & { model: string })[];
  competitors: {
    prompted?: boolean;
    name: string;
    mentions: Compared;
    recommendations: Compared;
  }[];
};

const count = <T>(rows: T[], test: (row: T) => boolean) =>
  rows.filter(test).length;
const fraction = (value: number, total: number): Fraction | null =>
  total ? { count: value, total } : null;

function compare(
  current: Fraction | null,
  previous: Fraction | null,
  comparable: boolean
): Compared {
  return {
    current,
    previous,
    change:
      comparable && current && previous
        ? Math.round(
            (current.count / current.total - previous.count / previous.total) *
              100
          )
        : null,
  };
}

const conditions = (rows: WeeklySample[]) =>
  [...new Set(rows.map((row) => `${row.question}:${row.model}`))]
    .sort()
    .join('|');

export function compareWeeks(
  current: WeeklyMeasurement,
  previous: WeeklyMeasurement | null
): WeeklyChannel[] {
  const sameSetup =
    !!previous &&
    previous.panel === current.panel &&
    previous.method === current.method;

  return (['knowledge', 'web'] as const).flatMap((channel) => {
    const now = current.samples.filter((row) => row.channel === channel);
    if (!now.length) return [];
    const before =
      previous?.samples.filter((row) => row.channel === channel) ?? [];

    // Every row is compared only when the same questions reached the same models in both weeks.
    const pair = <T>(
      keep: (row: WeeklySample) => boolean,
      build: (
        now: WeeklySample[],
        before: WeeklySample[],
        comparable: boolean
      ) => T
    ) => {
      const left = now.filter(keep);
      const right = before.filter(keep);
      return build(
        left,
        right,
        sameSetup && !!right.length && conditions(left) === conditions(right)
      );
    };
    // Question numbers point at other wording once the panel changed.
    const metrics = (keep: (row: WeeklySample) => boolean): ComparedMetrics =>
      pair(keep, (left, right, comparable) => {
        const grounded = (rows: WeeklySample[]) =>
          rows.filter((row) => row.grounded);
        return {
          mentions: compare(
            fraction(
              count(left, (row) => row.mentioned),
              left.length
            ),
            fraction(
              count(right, (row) => row.mentioned),
              right.length
            ),
            comparable
          ),
          recommendations: compare(
            fraction(
              count(left, (row) => row.recommended),
              left.length
            ),
            fraction(
              count(right, (row) => row.recommended),
              right.length
            ),
            comparable
          ),
          ownCitations: compare(
            fraction(
              count(grounded(left), (row) => row.ownCited),
              grounded(left).length
            ),
            fraction(
              count(grounded(right), (row) => row.ownCited),
              grounded(right).length
            ),
            comparable
          ),
        };
      });

    const names = [
      ...new Set(
        now.flatMap((row) => row.competitors.map((item) => item.name))
      ),
    ];
    const rival = (name: string, field: 'mentioned' | 'recommended') =>
      pair(
        () => true,
        (left, right, comparable) => {
          const total = (rows: WeeklySample[]) =>
            fraction(
              count(rows, (row) =>
                row.competitors.some(
                  (item) => item.name === name && item[field]
                )
              ),
              count(rows, (row) =>
                row.competitors.some((item) => item.name === name)
              )
            );
          return compare(total(left), total(right), comparable);
        }
      );
    const grounded = now.filter((row) => row.grounded);

    return [
      {
        channel,
        comparability: pair(
          () => true,
          (_left, right, comparable): Comparability =>
            comparable
              ? 'compared'
              : right.length
                ? 'conditions_changed'
                : 'no_previous'
        ),
        counts: {
          samples: now.length,
          mentions: count(now, (row) => row.mentioned),
          recommendations: count(now, (row) => row.recommended),
          groundedSamples: grounded.length,
          ownCitations: count(grounded, (row) => row.ownCited),
        },
        total: metrics(() => true),
        questions: [...new Set(now.map((row) => row.question))]
          .sort((a, b) => a - b)
          .map((question) => ({
            question,
            ...metrics(
              (row) =>
                row.question === question && (sameSetup || now.includes(row))
            ),
          })),
        models: [...new Set(now.map((row) => row.model))]
          .sort()
          .map((model) => ({
            model,
            ...metrics((row) => row.model === model),
          })),
        competitors: names.map((name) => ({
          ...(now.some((row) =>
            row.competitors.some((item) => item.name === name && item.prompted)
          )
            ? { prompted: true }
            : {}),
          name,
          mentions: rival(name, 'mentioned'),
          recommendations: rival(name, 'recommended'),
        })),
      },
    ];
  });
}

export function shiftWeek(week: string, weeks: number): string {
  const day = new Date(`${week}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + weeks * 7);
  return day.toISOString().slice(0, 10);
}
