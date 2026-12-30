import { countNamedBrands } from './brand-aggregation';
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
      brands: countNamedBrands(
        // Both files keep the measured order.
        (data.answers ?? []).map((answer, index) => ({
          ...answer,
          names: recommendations[locale][data.channel][index],
        })),
        stored.input.brand,
        locale,
        { ...stored.input, questions: data.questions }
      ),
    })),
  };
}

export const saleMorningExamples: Record<Locale, Result> = {
  ko: example('ko'),
  en: example('en'),
};
