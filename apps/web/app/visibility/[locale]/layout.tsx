import { notFound } from 'next/navigation';
import { isLocale } from '@/lib/visibility/messages';
import styles from '@/components/visibility/visibility.module.css';

export default async function VisibilityLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <div className={styles.site} lang={locale}>
      {children}
    </div>
  );
}
