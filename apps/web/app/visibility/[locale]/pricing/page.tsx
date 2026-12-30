import Link from 'next/link';
import { notFound } from 'next/navigation';
import { InquiryForm } from '@/components/visibility/forms';
import { VisibilityNavigation } from '@/components/visibility/navigation';
import { isLocale, messages } from '@/lib/visibility/messages';
import { visibilityMetadata } from '@/lib/visibility/metadata';
import styles from '@/components/visibility/visibility.module.css';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return visibilityMetadata(locale, '/pricing');
}

export default async function VisibilityPricing({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const copy = messages[locale];
  return (
    <>
      <VisibilityNavigation locale={locale} section="/pricing" />
      <div className={styles.content}>
        <section className={styles.hero}>
          <div className={styles.lead}>
            <h1>{copy.pricingTitle}</h1>
            <p>{copy.pricingDescription}</p>
          </div>
          <div className={styles.card}>
            <h2>{copy.report}</h2>
            <p>{copy.contact}</p>
            <InquiryForm locale={locale} />
          </div>
        </section>
        <footer className={styles.footer}>
          <Link href="/governance-plans">{copy.legacy}</Link>
        </footer>
      </div>
    </>
  );
}
