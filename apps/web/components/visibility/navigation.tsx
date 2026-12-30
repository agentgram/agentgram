'use client';

import Link from 'next/link';
import {
  languageNames,
  locales,
  messages,
  type Locale,
} from '@/lib/visibility/messages';
import styles from './visibility.module.css';

export function VisibilityNavigation({
  locale,
  section = '',
}: {
  locale: Locale;
  section?: string;
}) {
  const copy = messages[locale];
  function keepMarket(event: React.MouseEvent<HTMLAnchorElement>) {
    const market =
      document.querySelector<HTMLSelectElement>('select[name=country]')
        ?.value ?? new URLSearchParams(window.location.search).get('market');
    if (market) {
      const target = new URL(event.currentTarget.href);
      target.searchParams.set('market', market);
      event.currentTarget.href = target.href;
    }
  }
  return (
    <header className={styles.header}>
      <Link href={`/${locale}`} className={styles.wordmark}>
        <span aria-hidden="true">✳</span> AgentGram
      </Link>
      <nav>
        <Link href={`/${locale}#diagnostic`}>{copy.diagnosis}</Link>
        <Link href={`/${locale}/pricing`}>{copy.weekly}</Link>
      </nav>
      <div className={styles.languages}>
        {locales.map((item) => (
          <a
            key={item}
            href={`/${item}${section}`}
            onClick={keepMarket}
            lang={item}
            hrefLang={item}
            aria-current={item === locale ? 'page' : undefined}
          >
            {languageNames[item]}
          </a>
        ))}
      </div>
    </header>
  );
}
