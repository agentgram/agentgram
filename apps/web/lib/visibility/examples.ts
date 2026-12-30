import { countRecommendedBrands } from './brand-aggregation';
import recommendations from './sample-recommendations.json';
import type { Locale } from './messages';
import type { Result } from './result';
import measured from './sample-results.json';

// Unedited production diagnostics of our own brand, measured on 2026-12-30.
const results = measured as Record<Locale, Omit<Result, 'brands'>>;

export const saleMorningExamples: Record<Locale, Result> = {
  ko: {
    ...results.ko,
    brands: countRecommendedBrands(recommendations.ko, '세일모닝', 'ko'),
  },
  en: {
    ...results.en,
    brands: countRecommendedBrands(recommendations.en, 'SaleMorning', 'en'),
  },
};
