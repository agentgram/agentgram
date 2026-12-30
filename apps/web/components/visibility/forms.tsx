'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import {
  countries,
  diagnosticInput,
  type Diagnostic,
} from '@/lib/visibility/input';
import { buyerQuestions } from '@/lib/visibility/questions';
import {
  languageNames,
  locales,
  messages,
  type Locale,
} from '@/lib/visibility/messages';
import type { Result } from '@/lib/visibility/result';
import { VisibilityReport } from './report';
import styles from './visibility.module.css';

type Status =
  | 'waiting'
  | 'measuring'
  | 'invalid'
  | 'rate_limited'
  | 'daily_limit'
  | 'unavailable'
  | 'failed'
  | 'disconnect'
  | 'sending'
  | 'sent'
  | 'already_measured';
const apiErrors = new Set<string>([
  'invalid',
  'rate_limited',
  'daily_limit',
  'unavailable',
  'failed',
  'already_measured',
]);
const stateFrom = (state: unknown) =>
  typeof state === 'string' && apiErrors.has(state)
    ? (state as Status)
    : 'disconnect';
const jsonOptions = (payload: object) => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(payload),
});

export function DiagnosticForm({
  locale,
  country,
  initialId,
}: {
  locale: Locale;
  country?: (typeof countries)[number];
  initialId?: string;
}) {
  const copy = messages[locale];
  const [status, setStatus] = useState<Status | undefined>(
    initialId ? 'waiting' : undefined
  );
  const [draft, setDraft] = useState<Diagnostic>();
  const [prompts, setPrompts] = useState<[string, string]>();
  const [result, setResult] = useState<Result>();
  const [job, setJob] = useState<string | undefined>(initialId);
  const [resultId, setResultId] = useState<string | undefined>(initialId);
  const busy = status === 'waiting' || status === 'measuring';

  useEffect(() => {
    if (!job) return;
    const abort = new AbortController();
    let timeout: ReturnType<typeof setTimeout>;
    async function refresh() {
      try {
        const response = await fetch(`/api/visibility/diagnostics/${job}`, {
          signal: abort.signal,
        });
        const body = await response.json();
        if (abort.signal.aborted) return;
        if (body.state === 'done') {
          setResult(body.result);
          setStatus(undefined);
          setJob(undefined);
        } else if (body.state === 'queued' || body.state === 'running') {
          setStatus(body.state === 'queued' ? 'waiting' : 'measuring');
          timeout = setTimeout(refresh, 2500);
        } else {
          setStatus(stateFrom(body.state));
          setJob(undefined);
        }
      } catch {
        if (!abort.signal.aborted) {
          setStatus('disconnect');
          setJob(undefined);
        }
      }
    }
    void refresh();
    return () => {
      abort.abort();
      clearTimeout(timeout);
    };
  }, [job]);

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = diagnosticInput.safeParse(
      Object.fromEntries(new FormData(event.currentTarget))
    );
    if (!parsed.success) {
      setStatus('invalid');
      return;
    }
    setStatus(undefined);
    setDraft(parsed.data);
    setPrompts(buyerQuestions(parsed.data));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !draft || !prompts) return;
    setStatus('waiting');
    setResult(undefined);
    try {
      const response = await fetch(
        '/api/visibility/diagnostics',
        jsonOptions({ ...draft, questions: prompts })
      );
      const body = await response.json();
      if (body.state === 'accepted') {
        setJob(body.id);
        setResultId(body.id);
      } else setStatus(stateFrom(body.state));
    } catch {
      setStatus('disconnect');
    }
  }

  return (
    <>
      {!initialId && (
        <form
          onSubmit={review}
          className={styles.form}
          id="diagnostic"
          hidden={!!draft}
        >
          <div className={styles.fields}>
            <label>
              {copy.brand}
              <input
                name="brand"
                required
                maxLength={80}
                placeholder={copy.brandPlaceholder}
              />
            </label>
            <label>
              {copy.site}
              <input
                name="site"
                required
                maxLength={250}
                inputMode="url"
                placeholder={copy.sitePlaceholder}
              />
            </label>
          </div>
          <details>
            <summary>{copy.countOptions}</summary>
            <p>{copy.countHint}</p>
            <label>
              {copy.aliases}
              <input name="aliases" maxLength={810} />
            </label>
            <label>
              {copy.extraSites}
              <input name="extraSites" maxLength={2510} />
            </label>
            <label>
              {copy.excludedPaths}
              <input
                name="excludedPaths"
                maxLength={2510}
                placeholder="docs.example.com/guest"
              />
            </label>
          </details>
          <label>
            {copy.topic}
            <input
              name="topic"
              required
              maxLength={320}
              placeholder={copy.topicPlaceholder}
            />
          </label>
          <label>
            {copy.secondTopic}
            <input name="secondTopic" maxLength={320} />
          </label>
          <div className={styles.options}>
            <label>
              <select aria-label={copy.topic} name="mode">
                <option value="category">{copy.category}</option>
                <option value="question">{copy.question}</option>
              </select>
            </label>
            <label>
              {copy.language}
              <select name="language" defaultValue={locale}>
                {locales.map((language) => (
                  <option key={language} value={language}>
                    {languageNames[language]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {copy.country}
              <select
                name="country"
                defaultValue={country ?? (locale === 'ko' ? 'KR' : 'US')}
              >
                {countries.map((country) => (
                  <option key={country} value={country}>
                    {copy[country]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <button type="submit">
            {copy.review} <span aria-hidden="true">↗</span>
          </button>
          <p className={styles.note}>{copy.scope}</p>
        </form>
      )}
      {draft && prompts && (
        <form onSubmit={submit} className={styles.form}>
          <p>
            {copy.industry} · {draft.topic}
          </p>
          {!!draft.aliases?.length && (
            <p>
              {copy.aliases} · {draft.aliases.join(', ')}
            </p>
          )}
          {!!draft.extraSites?.length && (
            <p>
              {copy.extraSites} · {draft.extraSites.join(', ')}
            </p>
          )}
          {!!draft.excludedPaths?.length && (
            <p>
              {copy.excludedPaths} · {draft.excludedPaths.join(', ')}
            </p>
          )}
          {prompts.map((question, index) => (
            <label key={index}>
              {copy.question} {index + 1}
              <textarea
                value={question}
                maxLength={500}
                rows={3}
                required
                disabled={busy}
                onChange={(event) =>
                  setPrompts(
                    index === 0
                      ? [event.target.value, prompts[1]]
                      : [prompts[0], event.target.value]
                  )
                }
              />
            </label>
          ))}
          <button disabled={busy} type="submit">
            {copy.run} <span aria-hidden="true">↗</span>
          </button>
          <button
            disabled={busy}
            className={styles.edit}
            type="button"
            onClick={() => setDraft(undefined)}
          >
            {copy.edit}
          </button>
        </form>
      )}
      <div aria-live="polite" className={styles.feedback}>
        {status && <p role="status">{copy[status]}</p>}
        {result && <VisibilityReport result={result} locale={locale} />}
        {!initialId && resultId && result && (
          <Link
            className={styles.policy}
            href={`/${locale}/results/${resultId}`}
          >
            {copy.share}
          </Link>
        )}
      </div>
    </>
  );
}

export function InquiryForm({ locale }: { locale: Locale }) {
  const copy = messages[locale];
  const [receipt, setReceipt] = useState('');
  const [requestId, setRequestId] = useState('');
  const [status, setStatus] = useState<Status>();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === 'sending') return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const id = requestId || crypto.randomUUID();
    setRequestId(id);
    setStatus('sending');
    try {
      const response = await fetch(
        '/api/visibility/inquiries',
        jsonOptions({
          ...Object.fromEntries(fields),
          requestId: id,
          language: locale,
          consent: fields.get('consent') === 'on',
        })
      );
      const body = await response.json();
      if (body.state === 'sent') {
        setReceipt(body.id);
        setStatus('sent');
        setRequestId('');
        form.reset();
      } else setStatus(stateFrom(body.state));
    } catch {
      setStatus('disconnect');
    }
  }

  return (
    <form onSubmit={submit} className={styles.form} id="inquiry">
      <div className={styles.fields}>
        <label>
          {copy.brand}
          <input
            name="brand"
            required
            maxLength={100}
            autoComplete="organization"
          />
        </label>
        <label>
          {copy.name}
          <input name="name" required maxLength={100} autoComplete="name" />
        </label>
        <label>
          {copy.email}
          <input
            name="email"
            type="email"
            required
            maxLength={254}
            autoComplete="email"
          />
        </label>
        <label>
          {copy.phone}
          <input name="phone" type="tel" maxLength={32} autoComplete="tel" />
        </label>
      </div>
      <label>
        {copy.optionalSite}
        <input name="site" maxLength={250} inputMode="url" autoComplete="url" />
      </label>
      <label>
        {copy.message}
        <textarea name="message" maxLength={1500} rows={3} />
      </label>
      <div>
        <label className={styles.consent}>
          <input name="consent" type="checkbox" required />
          {copy.consent}
        </label>
        <Link className={styles.policy} href={`/${locale}/privacy`}>
          {copy.privacy}
        </Link>
      </div>
      <button disabled={status === 'sending'} type="submit">
        {copy.send} <span aria-hidden="true">↗</span>
      </button>
      {status && (
        <p role="status">
          {copy[status]}
          {status === 'sent' && ` · ${receipt}`}
        </p>
      )}
    </form>
  );
}
