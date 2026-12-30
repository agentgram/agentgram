import { Fragment } from 'react';
import {
  languageNames,
  messages,
  type Locale,
} from '@/lib/visibility/messages';
import type {
  Citation,
  Measurement,
  ReportChannel,
  Result,
} from '@/lib/visibility/result';
import styles from './visibility.module.css';

function AnswerText({
  text,
  citations = [],
}: {
  text: string;
  citations?: Citation[];
}) {
  const characters = [...text];
  const fragments: { text: string; citation: Citation }[] = [];
  let cursor = 0;
  for (const citation of [...citations].sort((a, b) => a.end - b.end)) {
    if (
      !citation.url.startsWith('https://') ||
      citation.end < cursor ||
      citation.end > characters.length
    )
      continue;
    fragments.push({
      text: characters.slice(cursor, citation.end).join(''),
      citation,
    });
    cursor = citation.end;
  }
  return (
    <p>
      {fragments.map(({ text, citation }, index) => (
        <Fragment key={index}>
          {text}{' '}
          <a href={citation.url} target="_blank" rel="noreferrer">
            {citation.title || citation.url}
          </a>
        </Fragment>
      ))}
      {characters.slice(cursor).join('')}
    </p>
  );
}

function ChannelReport({
  data,
  input,
  locale,
  channel,
}: {
  data: Measurement;
  input: Result['input'];
  locale: Locale;
  channel: ReportChannel;
}) {
  const copy = messages[locale];
  const percent = data.samples
    ? Math.round((data.mentions * 100) / data.samples)
    : 0;
  const measured = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Seoul',
  }).format(new Date(data.measuredAt));
  const competitor = data.brands[0];
  const nextStep =
    data.samples >= 5 && !data.mentions && competitor && competitor.count >= 2
      ? copy.nextEvidence.replace(
          /\{(competitor|count|total|brand)\}/g,
          (_, key: string) =>
            ({
              competitor: competitor.name,
              count: String(competitor.count),
              total: String(data.samples),
              brand: input.brand,
            })[key] ?? ''
        )
      : null;
  return (
    <section className={styles.result}>
      <h2 className={styles.channelTitle}>
        {channel === 'web' ? copy.webTitle : copy.knowledgeTitle}
      </h2>
      <div className={styles.resultSummary}>
        <div className={styles.score}>
          <div>
            <strong>{data.samples ? `${percent}%` : '—'}</strong>
            <p>{copy.mention}</p>
          </div>
          <span>
            {data.mentions} / {data.samples}
          </span>
        </div>
        <dl className={styles.summaryMetrics}>
          <div>
            <dt>{copy.valid}</dt>
            <dd>
              {data.samples} / {data.planned}
            </dd>
          </div>
          <div>
            <dt>{copy.recommendation}</dt>
            <dd>
              {data.recommendations} / {data.samples}
            </dd>
          </div>
          <div>
            <dt>{copy.ownCitation}</dt>
            <dd>
              {data.groundedSamples
                ? `${data.ownCitations} / ${data.groundedSamples}`
                : copy.citationUnavailable}
            </dd>
          </div>
          {typeof data.searchRequests === 'number' && (
            <div>
              <dt>{copy.searches}</dt>
              <dd>{data.searchRequests}</dd>
            </div>
          )}
        </dl>
      </div>
      <p className={styles.note}>{copy.smallSample}</p>
      {nextStep && (
        <aside className={styles.nextStep}>
          <h4>{copy.nextStep}</h4>
          <p>{copy.nextAction}</p>
          <p className={styles.note}>{nextStep}</p>
        </aside>
      )}
      <div className={styles.reportSections}>
        <div>
          <h4>{copy.competitors}</h4>
          {data.brands.length ? (
            <ul className={styles.brands}>
              {data.brands.map((brand) => (
                <li key={brand.name}>
                  {brand.name}{' '}
                  <span>
                    {brand.count}/{data.samples}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p>{copy.none}</p>
          )}
          <h4>{copy.sources}</h4>
          {data.sources.length ? (
            <ul className={styles.sources}>
              {data.sources.map((source) => (
                <li key={source.url}>
                  <a href={source.url} target="_blank" rel="noreferrer">
                    {source.title || new URL(source.url).hostname}
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p>{data.groundedSamples ? copy.none : copy.citationUnavailable}</p>
          )}
          {!!data.modelLinks.length && (
            <>
              <h4>{copy.unverified}</h4>
              <ul className={styles.sources}>
                {data.modelLinks.map((source) => (
                  <li key={source.url}>{source.url}</li>
                ))}
              </ul>
            </>
          )}
        </div>
        <dl className={styles.details}>
          <div>
            <dt>{copy.brand}</dt>
            <dd>
              {input.brand} · {input.site}
            </dd>
          </div>
          <div>
            <dt>{copy.market}</dt>
            <dd>
              {languageNames[input.language]} · {copy[input.country]}
            </dd>
          </div>
          <div>
            <dt>{copy.model}</dt>
            <dd>{data.models.join(', ')}</dd>
          </div>
          <div>
            <dt>{copy.measured}</dt>
            <dd>{measured} KST</dd>
          </div>
          <div>
            <dt>{copy.prompt}</dt>
            {data.questions.map((question) => (
              <dd key={question}>{question}</dd>
            ))}
          </div>
        </dl>
      </div>
      {!!data.answers.length && (
        <section className={styles.answers}>
          <h4>{copy.original}</h4>
          {data.answers.map((answer, index) => (
            <details key={`${answer.model}-${index}`}>
              <summary>
                {answer.model} · {answer.repeat} · {answer.question}
              </summary>
              {answer.rank !== null && (
                <p>
                  {copy.rank} · {answer.rank}
                </p>
              )}
              <AnswerText text={answer.text} citations={answer.citations} />
            </details>
          ))}
        </section>
      )}
    </section>
  );
}

export function VisibilityReport({
  result,
  locale,
}: {
  result: Result;
  locale: Locale;
}) {
  const channels = result.channels?.length
    ? result.channels
    : [
        {
          ...result,
          channel: result.groundedSamples
            ? ('web' as const)
            : ('knowledge' as const),
        },
      ];
  return (
    <>
      {result.budgetStopped && <p>{messages[locale].daily_limit}</p>}
      {channels.map((data) => (
        <ChannelReport
          key={data.channel}
          data={data}
          input={result.input}
          locale={locale}
          channel={data.channel}
        />
      ))}
    </>
  );
}
