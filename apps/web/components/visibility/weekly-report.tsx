import Link from 'next/link';
import { fill, messages, type Locale } from '@/lib/visibility/messages';
import { nextStepFor } from '@/lib/visibility/next-step';
import {
  shiftWeek,
  type Compared,
  type ComparedMetrics,
  type Fraction,
  type WeeklyChannel,
} from '@/lib/visibility/weekly';
import type {
  MarketReport,
  WeeklyReport,
} from '@/lib/visibility/weekly-storage';
import { NextStepCard, OriginalAnswers } from './report';
import styles from './visibility.module.css';

const metricKeys = ['mentions', 'recommendations', 'ownCitations'] as const;

function Value({ value }: { value: Fraction | null }) {
  if (!value) return <>—</>;
  return (
    <>
      <strong>{Math.round((value.count * 100) / value.total)}%</strong>{' '}
      <small>
        {value.count}/{value.total}
      </small>
    </>
  );
}

function Change({ value, locale }: { value: number | null; locale: Locale }) {
  if (value === null) return <>—</>;
  const signed = value > 0 ? `+${value}` : String(value).replace('-', '−');
  return <>{fill(messages[locale].points, { value: signed })}</>;
}

type Row = { label: string; note?: string; value: Compared };

function ComparisonTable({
  caption,
  groups,
  locale,
}: {
  caption: string;
  groups: { title?: string; rows: Row[] }[];
  locale: Locale;
}) {
  const copy = messages[locale];
  return (
    <table className={styles.comparison}>
      <caption>{caption}</caption>
      <thead>
        <tr>
          <th scope="col">{copy.item}</th>
          <th scope="col">{copy.lastWeek}</th>
          <th scope="col">{copy.thisWeek}</th>
          <th scope="col">{copy.change}</th>
        </tr>
      </thead>
      {groups.map((group, index) => (
        <tbody key={group.title ?? index}>
          {group.title && (
            <tr>
              <th scope="rowgroup" colSpan={4} className={styles.group}>
                {group.title}
              </th>
            </tr>
          )}
          {group.rows.map((row) => (
            <tr key={row.label}>
              <th scope="row">
                {row.label}
                {row.note && <small>{row.note}</small>}
              </th>
              <td>
                <Value value={row.value.previous} />
              </td>
              <td>
                <Value value={row.value.current} />
              </td>
              <td>
                <Change value={row.value.change} locale={locale} />
              </td>
            </tr>
          ))}
        </tbody>
      ))}
    </table>
  );
}

function ChannelComparison({
  data,
  market,
  locale,
}: {
  data: WeeklyChannel;
  market: MarketReport;
  locale: Locale;
}) {
  const copy = messages[locale];
  const short = {
    mentions: copy.mentionShort,
    recommendations: copy.recommendShort,
    ownCitations: copy.citeShort,
  };
  const detail = (title: string, metrics: ComparedMetrics) => ({
    title,
    rows: metricKeys
      .filter((key) => metrics[key].current)
      .map((key) => ({ label: short[key], value: metrics[key] })),
  });
  return (
    <section className={styles.result}>
      <h3 className={styles.channelTitle}>
        {data.channel === 'web' ? copy.webTitle : copy.knowledgeTitle}
      </h3>
      <ComparisonTable
        caption={
          data.comparability === 'compared'
            ? copy.compared
            : data.comparability === 'no_previous'
              ? copy.noPrevious
              : copy.conditionsChanged
        }
        groups={[
          {
            rows: [
              { label: copy.mention, value: data.total.mentions },
              {
                label: copy.recommendation,
                value: data.total.recommendations,
              },
              {
                label: copy.ownCitation,
                note: data.counts.groundedSamples
                  ? undefined
                  : copy.citationUnavailable,
                value: data.total.ownCitations,
              },
            ],
          },
        ]}
        locale={locale}
      />
      {!!data.competitors.length && (
        <ComparisonTable
          caption={copy.trackedCompetitors}
          groups={data.competitors.map((item) => ({
            title: item.prompted
              ? item.name + ' (' + copy.prompted + ')'
              : item.name,
            rows: [
              { label: copy.mentionShort, value: item.mentions },
              { label: copy.recommendShort, value: item.recommendations },
            ],
          }))}
          locale={locale}
        />
      )}
      <details className={styles.answers}>
        <summary>
          {copy.byQuestion} · {copy.byModel}
        </summary>
        <ComparisonTable
          caption={copy.byQuestion}
          groups={data.questions.map((item) =>
            detail(market.questions[item.question] ?? '', item)
          )}
          locale={locale}
        />
        <ComparisonTable
          caption={copy.byModel}
          groups={data.models.map((item) => detail(item.model, item))}
          locale={locale}
        />
      </details>
    </section>
  );
}

function MarketSection({
  market,
  report,
  locale,
  day,
}: {
  market: MarketReport;
  report: WeeklyReport;
  locale: Locale;
  day: (value: string) => string;
}) {
  const copy = messages[locale];
  const written = (note: MarketReport['workDone']) =>
    note?.[locale] ?? Object.values(note ?? {})[0];
  const step = nextStepFor(
    market.channels.map((channel) => ({
      ...channel.counts,
      channel: channel.channel,
      questions: channel.questions.map((item) => ({
        text: market.questions[item.question] ?? '',
        samples: item.mentions.current?.total ?? 0,
        mentions: item.mentions.current?.count ?? 0,
      })),
    })),
    market.country
  );
  const action = written(market.nextAction);
  const nextWeek = shiftWeek(report.week, 1);
  return (
    <section className={styles.market}>
      <h2>
        {copy[market.country]} · {messages[market.language].nativeName}
      </h2>
      {market.measuredAt && (
        <p className={styles.note}>
          {copy.measured}{' '}
          {new Intl.DateTimeFormat(locale, {
            dateStyle: 'medium',
            timeStyle: 'short',
            timeZone: 'Asia/Seoul',
          }).format(new Date(market.measuredAt))}{' '}
          KST
        </p>
      )}
      <p className={styles.note}>{copy.countRule}</p>
      {!!market.rules?.aliases?.length && (
        <p>
          {copy.aliases} · {market.rules.aliases.join(', ')}
        </p>
      )}
      {!!market.rules?.extraSites?.length && (
        <p>
          {copy.extraSites} · {market.rules.extraSites.join(', ')}
        </p>
      )}
      {!!market.rules?.excludedPaths?.length && (
        <p>
          {copy.excludedPaths} · {market.rules.excludedPaths.join(', ')}
        </p>
      )}
      {market.measuredQuestions < market.questions.length && (
        <p>
          {market.measuredQuestions
            ? fill(copy.unfinished, {
                count: market.measuredQuestions,
                total: market.questions.length,
              })
            : copy.notMeasured}
        </p>
      )}
      {market.channels.map((channel) => (
        <ChannelComparison
          key={channel.channel}
          data={channel}
          market={market}
          locale={locale}
        />
      ))}
      {!!market.channels.length && (
        <p className={styles.note}>{copy.weeklySample}</p>
      )}
      <div className={styles.workNotes}>
        <aside className={styles.nextStep}>
          <h4>{copy.workDone}</h4>
          <p>{written(market.workDone) ?? copy.noWorkDone}</p>
        </aside>
        {action || !step ? (
          <aside className={styles.nextStep}>
            <h4>{copy.thisWeekAction}</h4>
            <p>{action ?? copy.noAction}</p>
          </aside>
        ) : (
          <NextStepCard
            step={step}
            brand={report.brand}
            site={report.site}
            locale={locale}
            title={copy.thisWeekAction}
          />
        )}
      </div>
      {!report.weeks.includes(nextWeek) && (
        <p>
          {copy.nextMeasurement} · {fill(copy.planned, { date: day(nextWeek) })}
        </p>
      )}
      <OriginalAnswers
        answers={market.samples.map((sample) => ({
          model: sample.model,
          question: market.questions[sample.question] ?? '',
          repeat: sample.repeat,
          text: sample.answer,
          citations: sample.citations,
        }))}
        locale={locale}
      />
    </section>
  );
}

export function WeeklyReportView({
  report,
  locale,
  path,
}: {
  report: WeeklyReport;
  locale: Locale;
  path: string;
}) {
  const copy = messages[locale];
  const formatter = new Intl.DateTimeFormat(locale, {
    dateStyle: 'long',
    timeZone: 'UTC',
  });
  const day = (value: string) =>
    formatter.format(new Date(`${value}T00:00:00Z`));
  return (
    <>
      {report.isSample && (
        <p role="note" className={styles.sampleData}>
          {copy.sampleData}
        </p>
      )}
      <h1>
        {report.brand} <span>{copy.weeklyReport}</span>
      </h1>
      <p className={styles.note}>
        {report.site}
        {report.week && ` · ${fill(copy.weekOf, { date: day(report.week) })}`}
      </p>
      {report.weeks.length > 1 && (
        <nav className={styles.weeks} aria-label={copy.otherWeeks}>
          {report.weeks.map((week) => (
            <Link
              key={week}
              href={`${path}?week=${week}`}
              prefetch={false}
              aria-current={week === report.week ? 'page' : undefined}
            >
              {day(week)}
            </Link>
          ))}
        </nav>
      )}
      {report.markets.length ? (
        report.markets.map((market) => (
          <MarketSection
            key={`${market.country}:${market.language}`}
            market={market}
            report={report}
            locale={locale}
            day={day}
          />
        ))
      ) : (
        <p>{copy.notMeasured}</p>
      )}
    </>
  );
}
