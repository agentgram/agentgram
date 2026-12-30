import Link from 'next/link';
import { notFound } from 'next/navigation';
import { VisibilityReport } from '@/components/visibility/report';
import { saleMorningExamples } from '@/lib/visibility/examples';
import { DiagnosticForm } from '@/components/visibility/forms';
import { VisibilityNavigation } from '@/components/visibility/navigation';
import { isLocale, messages } from '@/lib/visibility/messages';
import { visibilityMetadata } from '@/lib/visibility/metadata';
import { countries } from '@/lib/visibility/input';
import styles from '@/components/visibility/visibility.module.css';

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ market?: string }>;
};

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return visibilityMetadata(locale, '');
}

export default async function VisibilityPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const copy = messages[locale];
  const { market } = await searchParams;
  const country = countries.find((value) => value === market);
  const privacyHref = `/${locale}/privacy`;
  return (
    <>
      <VisibilityNavigation locale={locale} />
      <div className={styles.content}>
        <section className={styles.hero}>
          <div className={styles.lead}>
            <h1>{copy.title}</h1>
            <p>{copy.description}</p>
            <a href="#example">
              {copy.example} <span aria-hidden="true">↓</span>
            </a>
          </div>
          <div className={styles.card}>
            <h2>{copy.diagnosis}</h2>
            <DiagnosticForm locale={locale} country={country} />
          </div>
        </section>
        <section className={styles.example} id="example">
          <div>
            <h2>{copy.example}</h2>
            <p>{copy.methodology}</p>
          </div>
          <div className={styles.card}>
            <VisibilityReport
              result={saleMorningExamples[locale]}
              locale={locale}
            />
          </div>
        </section>
        <section className={styles.weekly}>
          <div>
            <h2>{copy.pricingTitle}</h2>
            <p>{copy.pricingDescription}</p>
          </div>
          <Link className={styles.cta} href={`/${locale}/pricing#inquiry`}>
            {copy.report} ↗
          </Link>
        </section>
        <footer className={styles.footer}>
          <span>AgentGram</span>
          <Link href={privacyHref}>{copy.privacy}</Link>
          <Link href="/governance-plans">{copy.legacy}</Link>
        </footer>
      </div>
    </>
  );
}
