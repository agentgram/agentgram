import { notFound } from 'next/navigation';
import { VisibilityNavigation } from '@/components/visibility/navigation';
import { WeeklyReportView } from '@/components/visibility/weekly-report';
import { isLocale, messages } from '@/lib/visibility/messages';
import { loadWeeklyReport } from '@/lib/visibility/weekly-storage';
import styles from '@/components/visibility/visibility.module.css';

type Props = {
  params: Promise<{ locale: string; token: string }>;
  searchParams: Promise<{ week?: string | string[] }>;
};

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return {
    title: messages[locale].weeklyReport,
    description: null,
    robots: { index: false, follow: false },
    alternates: { canonical: null },
    openGraph: null,
    twitter: null,
  };
}

export default async function WeeklyReportPage({
  params,
  searchParams,
}: Props) {
  const { locale, token } = await params;
  if (!isLocale(locale)) notFound();
  const { week } = await searchParams;
  const report = await loadWeeklyReport(
    token,
    typeof week === 'string' ? week : undefined
  );
  if (!report) notFound();
  return (
    <>
      <VisibilityNavigation locale={locale} section={`/reports/${token}`} />
      <div className={styles.content}>
        <article className={styles.weeklyReport}>
          <WeeklyReportView
            report={report}
            locale={locale}
            path={`/${locale}/reports/${token}`}
          />
        </article>
      </div>
    </>
  );
}
