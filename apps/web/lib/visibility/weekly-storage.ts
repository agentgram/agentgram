import 'server-only';
import { createHash } from 'node:crypto';
import type { Diagnostic } from './input';
import type { Locale } from './messages';
import type { Citation } from './result';
import { visibilityStore } from './storage';
import {
  compareWeeks,
  shiftWeek,
  type WeeklyChannel,
  type WeeklyMeasurement,
  type WeeklySample,
} from './weekly';

export type MarketReport = {
  country: Diagnostic['country'];
  language: Diagnostic['language'];
  rules: Pick<Diagnostic, 'aliases' | 'extraSites' | 'excludedPaths'>;
  questions: string[];
  measuredQuestions: number;
  measuredAt: string | null;
  channels: WeeklyChannel[];
  samples: WeeklySample[];
  workDone: Partial<Record<Locale, string>> | null;
  nextAction: Partial<Record<Locale, string>> | null;
};
export type WeeklyReport = {
  brand: string;
  site: string;
  isSample: boolean;
  week: string;
  weeks: string[];
  markets: MarketReport[];
};

type SampleRow = {
  job_id: string;
  channel: string | null;
  model: string;
  repeat: number;
  answer: string;
  mentioned: boolean;
  recommended: boolean;
  own_cited: boolean;
  grounded: boolean;
  competitors: WeeklySample['competitors'] | null;
  citations: Citation[] | null;
  observed_at: string;
};

const TOKEN = /^[A-Za-z0-9_-]{43}$/;

/** Reads only what belongs to the customer whose secret link was opened. */
export async function loadWeeklyReport(
  token: string,
  requestedWeek?: string
): Promise<WeeklyReport | null> {
  if (!TOKEN.test(token)) return null;
  const db = visibilityStore();
  const { data: customer } = await db
    .from('visibility_customers')
    .select('id,brand,site,is_sample')
    .eq('link_hash', createHash('sha256').update(token).digest('hex'))
    .is('closed_at', null)
    .maybeSingle()
    .throwOnError();
  if (!customer) return null;

  const { data: panels } = await db
    .from('visibility_panels')
    .select(
      'id,country,language,version,questions,aliases,extra_sites,excluded_paths'
    )
    .eq('customer_id', customer.id)
    .order('version', { ascending: false })
    .throwOnError();
  const { data: runs } = await db
    .from('visibility_weekly_runs')
    .select('id,panel_id,week,work_done,next_action')
    .in(
      'panel_id',
      panels.map((panel) => panel.id)
    )
    .order('week', { ascending: false })
    .throwOnError();
  const weeks = [...new Set(runs.map((run) => run.week))];
  const week =
    requestedWeek && weeks.includes(requestedWeek) ? requestedWeek : weeks[0];
  const base = {
    brand: customer.brand,
    site: customer.site,
    isSample: customer.is_sample,
  };
  if (!week) return { ...base, week: '', weeks, markets: [] };

  const lastWeek = shiftWeek(week, -1);
  const shown = runs.filter(
    (run) => run.week === week || run.week === lastWeek
  );
  const { data: links } = await db
    .from('visibility_weekly_jobs')
    .select('run_id,question,job_id')
    .in(
      'run_id',
      shown.map((run) => run.id)
    )
    .throwOnError();
  const jobIds = links.map((link) => link.job_id);
  const { data: jobs } = await db
    .from('visibility_jobs')
    .select('id,measurement_version')
    .in('id', jobIds)
    .eq('state', 'done')
    .throwOnError();
  // Five questions, at most twenty answers each, for two weeks of one market fit in one page of rows.
  const samples = (
    await Promise.all(
      shown.map(async (run) => {
        const { data } = await db
          .from('visibility_samples')
          .select(
            'job_id,observed_at,channel:observation->>channel,model:observation->>model,repeat:observation->repeat,answer:observation->>answer,mentioned:observation->mentioned,recommended:observation->recommended,own_cited:observation->ownCited,grounded:observation->grounded,competitors:observation->competitors,citations:observation->citations'
          )
          .in(
            'job_id',
            links
              .filter((link) => link.run_id === run.id)
              .map((link) => link.job_id)
          )
          .filter('observation->>state', 'eq', 'ok')
          .order('slot')
          .overrideTypes<SampleRow[], { merge: false }>()
          .throwOnError();
        return data;
      })
    )
  ).flat();

  const measurement = (run: (typeof runs)[number]) => {
    const own = links
      .filter((link) => link.run_id === run.id)
      .sort((a, b) => a.question - b.question)
      .flatMap((link) => {
        const job = jobs.find((item) => item.id === link.job_id);
        return job ? [{ ...link, method: job.measurement_version }] : [];
      });
    const rows = own.flatMap((link) =>
      samples
        .filter((row) => row.job_id === link.job_id)
        .map((row) => ({
          observedAt: row.observed_at,
          sample: {
            question: link.question,
            model: row.model,
            channel: row.channel === 'web' ? 'web' : 'knowledge',
            repeat: row.repeat,
            answer: row.answer,
            mentioned: row.mentioned,
            recommended: row.recommended,
            ownCited: row.own_cited,
            grounded: row.grounded,
            competitors: row.competitors ?? [],
            citations: row.citations ?? [],
          } satisfies WeeklySample,
        }))
    );
    return {
      measuredQuestions: new Set(rows.map((row) => row.sample.question)).size,
      measuredAt:
        rows
          .map((row) => row.observedAt)
          .sort()
          .at(-1) ?? null,
      data: {
        panel: run.panel_id,
        // Turning live search on changes which models answer, and that is compared per model.
        method: [
          ...new Set(own.map((link) => link.method.replace(/:web$/, ''))),
        ]
          .sort()
          .join('|'),
        samples: rows.map((row) => row.sample),
      } satisfies WeeklyMeasurement,
    };
  };

  // Panels are sorted newest first, so each market keeps the latest one measured that week.
  const runFor = (market: string, inWeek: string) => {
    for (const panel of panels) {
      if (`${panel.country}:${panel.language}` !== market) continue;
      const run = shown.find(
        (item) => item.panel_id === panel.id && item.week === inWeek
      );
      if (run) return { panel, run };
    }
    return null;
  };
  const markets = [
    ...new Set(panels.map((panel) => `${panel.country}:${panel.language}`)),
  ]
    .sort()
    .flatMap((market) => {
      const current = runFor(market, week);
      if (!current) return [];
      const previous = runFor(market, lastWeek);
      const now = measurement(current.run);
      return [
        {
          country: current.panel.country,
          language: current.panel.language,
          rules: {
            aliases: current.panel.aliases,
            extraSites: current.panel.extra_sites,
            excludedPaths: current.panel.excluded_paths,
          },
          questions: current.panel.questions,
          measuredQuestions: now.measuredQuestions,
          measuredAt: now.measuredAt,
          channels: compareWeeks(
            now.data,
            previous && measurement(previous.run).data
          ),
          samples: now.data.samples,
          workDone: current.run.work_done,
          nextAction: current.run.next_action,
        },
      ];
    });
  return { ...base, week, weeks, markets };
}
