import { notFound } from 'next/navigation';
import { z } from 'zod';
import { DiagnosticForm } from '@/components/visibility/forms';
import { VisibilityNavigation } from '@/components/visibility/navigation';
import { isLocale, messages } from '@/lib/visibility/messages';
import styles from '@/components/visibility/visibility.module.css';

type Props = { params: Promise<{ locale: string; id: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return {
    title: messages[locale].resultTitle,
    robots: { index: false, follow: false },
    alternates: { canonical: null },
  };
}

export default async function SavedDiagnostic({ params }: Props) {
  const { locale, id } = await params;
  if (!isLocale(locale) || !z.string().uuid().safeParse(id).success) notFound();
  return (
    <>
      <VisibilityNavigation locale={locale} section={`/results/${id}`} />
      <div className={styles.content}>
        <section className={styles.savedReport}>
          <h1>{messages[locale].resultTitle}</h1>
          <div className={styles.card}>
            <DiagnosticForm locale={locale} initialId={id} />
          </div>
        </section>
      </div>
    </>
  );
}
