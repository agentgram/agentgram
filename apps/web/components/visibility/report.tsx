import { Fragment } from 'react';
import {
  fill,
  languageNames,
  messages,
  type Locale,
} from '@/lib/visibility/messages';
import {
  nextStepFor,
  type NextStep,
  type StepInput,
} from '@/lib/visibility/next-step';
import type {
  Citation,
  Measurement,
  ReportChannel,
  Result,
} from '@/lib/visibility/result';
import styles from './visibility.module.css';

// Providers write citations as Markdown links and use bold marks. Show links and plain words.
const plain = (text: string) =>
  text.replace(/\*\*/g, '').replace(/^#{1,6}\s+/gm, '');

function AnswerText({
  text,
  citations = [],
}: {
  text: string;
  citations?: Citation[];
}) {
  // Offsets count Unicode code points.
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
    const cited = characters.slice(citation.start, citation.end).join('');
    const end =
      citation.start >= cursor && cited.includes('](')
        ? citation.start
        : citation.end;
    fragments.push({ text: characters.slice(cursor, end).join(''), citation });
    cursor = citation.end;
  }
  return (
    <p>
      {fragments.map(({ text, citation }, index) => (
        <Fragment key={index}>
          {plain(text)}{' '}
          <a
            href={citation.url}
            title={citation.title || undefined}
            target="_blank"
            rel="noreferrer"
          >
            {new URL(citation.url).hostname.replace(/^www\./, '')}
          </a>
        </Fragment>
      ))}
      {plain(characters.slice(cursor).join(''))}
    </p>
  );
}

const stepCopy = {
  access: ['stepAccess', 'stepAccessWhy'],
  citation: ['stepCitation', 'stepCitationWhy'],
  facts: ['stepFacts', 'stepFactsWhy'],
  recommend: ['stepRecommend', 'stepRecommendWhy'],
  verify: ['stepVerify', 'stepVerifyWhy'],
} as const satisfies Record<
  NextStep['kind'],
  readonly [keyof (typeof messages)['en'], keyof (typeof messages)['en']]
>;

export function NextStepCard({
  step,
  brand,
  site,
  locale,
  title,
}: {
  step: NextStep;
  brand: string;
  site: string;
  locale: Locale;
  title: string;
}) {
  const copy = messages[locale];
  const [action, reason] = stepCopy[step.kind];
  const values = {
    brand,
    site,
    count: step.count,
    total: step.total,
    question: step.question ?? '',
  };
  return (
    <aside className={styles.nextStep}>
      <h4>{title}</h4>
      <p>{fill(copy[action], values)}</p>
      <p className={styles.note}>
        {fill(copy[reason], values)} {copy.noGuarantee}
      </p>
      <p className={styles.note}>
        {copy.evidence} ·{' '}
        {step.evidence.map((source, index) => (
          <Fragment key={source.url}>
            {index > 0 && ', '}
            <a href={source.url} target="_blank" rel="noreferrer">
              {source.title}
            </a>
          </Fragment>
        ))}
      </p>
    </aside>
  );
}

export type OriginalAnswer = {
  model: string;
  question: string;
  repeat: number;
  text: string;
  rank?: number | null;
  citations?: Citation[];
};

export function OriginalAnswers({
  answers,
  locale,
}: {
  answers: OriginalAnswer[];
  locale: Locale;
}) {
  const copy = messages[locale];
  if (!answers.length) return null;
  const questions = [...new Set(answers.map((answer) => answer.question))];
  return (
    <details className={styles.answers}>
      <summary>{fill(copy.original, { count: answers.length })}</summary>
      {questions.map((question) => (
        <section key={question}>
          <h4>{question}</h4>
          {answers
            .filter((answer) => answer.question === question)
            .map((answer) => (
              <details key={`${answer.model}-${answer.repeat}`}>
                <summary>
                  {answer.model} · {answer.repeat}
                </summary>
                {typeof answer.rank === 'number' && (
                  <p>
                    {copy.rank} · {answer.rank}
                  </p>
                )}
                <AnswerText text={answer.text} citations={answer.citations} />
              </details>
            ))}
        </section>
      ))}
    </details>
  );
}

function ChannelReport({
  data,
  locale,
  channel,
}: {
  data: Measurement;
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
        </dl>
      </div>
      <div className={styles.reportSections}>
        <div>
          <h4>{copy.competitors}</h4>
          {data.brands.length ? (
            <ul className={styles.brands}>
              {data.brands.map((brand) => (
                <li key={brand.name}>
                  {brand.name}{' '}
                  {brand.prompted && <small>({copy.prompted}) </small>}
                  <span>
                    {brand.count}/{data.samples}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p>{copy.none}</p>
          )}
          {!!data.groundedSamples && (
            <>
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
                <p>{copy.none}</p>
              )}
            </>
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
            <dt>{copy.model}</dt>
            <dd>{data.models.join(', ')}</dd>
          </div>
          <div>
            <dt>{copy.measured}</dt>
            <dd>{measured} KST</dd>
          </div>
        </dl>
      </div>
      <OriginalAnswers answers={data.answers} locale={locale} />
    </section>
  );
}

function stepInput(data: Measurement & { channel: ReportChannel }): StepInput {
  const judged = data.answers.every(
    (answer) => typeof answer.mentioned === 'boolean'
  );
  return {
    ...data,
    questions: judged
      ? data.questions.map((text) => {
          const answers = data.answers.filter(
            (answer) => answer.question === text
          );
          return {
            text,
            samples: answers.length,
            mentions: answers.filter((answer) => answer.mentioned).length,
          };
        })
      : undefined,
  };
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
  const { input } = result;
  const step = nextStepFor(channels.map(stepInput), input.country);
  const copy = messages[locale];
  return (
    <>
      {result.budgetStopped && <p>{copy.daily_limit}</p>}
      {channels.map((data) => (
        <ChannelReport
          key={data.channel}
          data={data}
          locale={locale}
          channel={data.channel}
        />
      ))}
      <div className={styles.shared}>
        <p className={styles.note}>{copy.smallSample}</p>
        <p className={styles.note}>{copy.countRule}</p>
        {step && (
          <NextStepCard
            step={step}
            brand={input.brand}
            site={input.site}
            locale={locale}
            title={copy.nextStep}
          />
        )}
        <dl className={styles.details}>
          <div>
            <dt>{copy.brand}</dt>
            <dd>
              {[input.brand, ...(input.aliases ?? [])].join(' / ')} ·{' '}
              {[input.site, ...(input.extraSites ?? [])].join(', ')}
              {!!input.excludedPaths?.length && (
                <small>
                  {' '}
                  · {copy.excludedPaths} ({input.excludedPaths.join(', ')})
                </small>
              )}
            </dd>
          </div>
          <div>
            <dt>{copy.market}</dt>
            <dd>
              {languageNames[input.language]} · {copy[input.country]}
            </dd>
          </div>
          <div>
            <dt>{copy.prompt}</dt>
            {result.questions.map((question) => (
              <dd key={question}>{question}</dd>
            ))}
          </div>
        </dl>
      </div>
    </>
  );
}
