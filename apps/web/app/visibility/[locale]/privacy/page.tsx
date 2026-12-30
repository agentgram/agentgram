import { notFound } from 'next/navigation';
import { VisibilityNavigation } from '@/components/visibility/navigation';
import { isLocale, messages } from '@/lib/visibility/messages';
import { visibilityMetadata } from '@/lib/visibility/metadata';
import styles from '@/components/visibility/visibility.module.css';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return visibilityMetadata(locale, '/privacy');
}

export default async function VisibilityPrivacy({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const copy = messages[locale];
  return (
    <>
      <VisibilityNavigation locale={locale} section="/privacy" />
      <div className={styles.content}>
        <section className={styles.example}>
          <h1>{copy.privacy}</h1>
          <div className={styles.card}>
            <p>{copy.privacyDetails}</p>
            <p>{copy.privacyChoice}</p>
          </div>
        </section>
      </div>
    </>
  );
}
