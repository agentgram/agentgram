import { countRecommendedBrands } from './brand-aggregation';
import type { Locale } from './messages';
import type { Measurement, ReportChannel, Result } from './result';
import recommendations from './sample-recommendations.json';
import measured from './sample-results.json';

// Unedited production diagnostics of our own brand, measured on 2026-12-30.
type Stored = Omit<Result, 'brands' | 'channels'> & {
  channels: (Omit<Measurement, 'brands'> & { channel: ReportChannel })[];
};
const results = measured as Record<Locale, Stored>;

function example(locale: Locale): Result {
  const stored = results[locale];
  return {
    ...stored,
    brands: [],
    channels: stored.channels.map((data) => ({
      ...data,
      brands: countRecommendedBrands(
        recommendations[locale][data.channel],
        stored.input.brand,
        locale
      ),
    })),
  };
}

export const saleMorningExamples: Record<Locale, Result> = {
  ko: example('ko'),
  en: example('en'),
};
