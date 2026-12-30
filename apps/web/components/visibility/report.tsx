import {
  languageNames,
  messages,
  type Locale,
} from '@/lib/visibility/messages';
import type { Result } from '@/lib/visibility/result';
import styles from './visibility.module.css';

export function VisibilityReport({
  result,
  locale,
}: {
  result: Result;
  locale: Locale;
}) {
  const copy = messages[locale];
  const percent = Math.round((result.mentions * 100) / result.samples);
  const measured = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Seoul',
  }).format(new Date(result.measuredAt));
  return (
    <div className={styles.result}>
      <div className={styles.score}>
        <div>
          <strong>{percent}%</strong>
          <p>{copy.mention}</p>
        </div>
        <span>
          {result.mentions} / {result.samples}
        </span>
      </div>
      <meter
        min={0}
        max={result.samples}
        value={result.mentions}
        aria-label={copy.mention}
      />
      <dl className={styles.details}>
        <div>
          <dt>{copy.brand}</dt>
          <dd>
            {result.input.brand} · {result.input.site}
          </dd>
        </div>
        <div>
          <dt>{copy.market}</dt>
          <dd>
            {languageNames[result.input.language]} ·{' '}
            {copy[result.input.country]}
          </dd>
        </div>
        <div>
          <dt>{copy.valid}</dt>
          <dd>
            {result.samples} / {result.planned}
          </dd>
        </div>
        <div>
          <dt>{copy.recommendation}</dt>
          <dd>
            {result.recommendations} / {result.samples}
          </dd>
        </div>
        <div>
          <dt>{copy.ownCitation}</dt>
          <dd>
            {result.groundedSamples
              ? `${result.ownCitations} / ${result.groundedSamples}`
              : copy.citationUnavailable}
          </dd>
        </div>
        <div>
          <dt>{copy.model}</dt>
          <dd>{result.models.join(', ')}</dd>
        </div>
        <div>
          <dt>{copy.measured}</dt>
          <dd>{measured} KST</dd>
        </div>
        <div>
          <dt>{copy.prompt}</dt>
          {result.questions.map((question) => (
            <dd key={question}>{question}</dd>
          ))}
        </div>
      </dl>
      <h3>{copy.competitors}</h3>
      {result.brands.length ? (
        <ul className={styles.brands}>
          {result.brands.map((brand) => (
            <li key={brand.name}>
              {brand.name}{' '}
              <span>
                {brand.count}/{result.samples}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p>{copy.none}</p>
      )}
      {result.budgetStopped && <p>{copy.daily_limit}</p>}
      <h3>{copy.sources}</h3>
      {result.sources.length ? (
        <ul className={styles.sources}>
          {result.sources.map((source) => (
            <li key={source.url}>
              <a href={source.url} target="_blank" rel="noreferrer">
                {source.title || new URL(source.url).hostname}
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p>{result.groundedSamples ? copy.none : copy.citationUnavailable}</p>
      )}
      {!!result.modelLinks.length && (
        <>
          <h3>{copy.unverified}</h3>
          <ul className={styles.sources}>
            {result.modelLinks.map((source) => (
              <li key={source.url}>{source.url}</li>
            ))}
          </ul>
        </>
      )}
      {!!result.answers.length && (
        <section className={styles.answers}>
          <h3>{copy.original}</h3>
          {result.answers.map((answer, index) => (
            <details key={`${answer.model}-${index}`}>
              <summary>
                {answer.model} · {answer.repeat} · {answer.question}
              </summary>
              {answer.rank !== null && (
                <p>
                  {copy.rank} · {answer.rank}
                </p>
              )}
              <p>{answer.text}</p>
            </details>
          ))}
        </section>
      )}
    </div>
  );
}
