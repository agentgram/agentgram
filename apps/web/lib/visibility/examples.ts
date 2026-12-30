import { countRecommendedBrands } from './brand-aggregation';
import observed from './sample-recommendations.json';
import type { Locale } from './messages';
import type { Result } from './result';

const measurements = {
  ko: {
    models: ['gemini-3.1-flash-lite', 'gemini-3.5-flash-lite'],
    answers: [],
    planned: 20,
    samples: 20,
    sources: [],
    mentions: 0,
    questions: [
      '대한민국 고객에게 추천할 만한 쇼핑 리워드 앱 서비스는 무엇인가요?',
      '대한민국 고객이 다음 요구에 맞는 서비스를 비교할 때 어떤 선택지를 추천하나요? "쇼핑 리워드 앱"',
    ],
    measuredAt: '2026-12-30T12:06:57.793295+00:00',
    modelLinks: [],
    ownCitations: 0,
    budgetStopped: false,
    groundedSamples: 0,
    recommendations: 0,
    input: {
      mode: 'category',
      site: 'salemorning.com',
      brand: '세일모닝',
      topic: '쇼핑 리워드 앱',
      country: 'KR',
      language: 'ko',
      secondTopic: '',
    },
  },
  en: {
    models: ['gemini-3.1-flash-lite', 'gemini-3.5-flash-lite'],
    answers: [],
    planned: 20,
    samples: 20,
    sources: [],
    mentions: 0,
    questions: [
      'Which services for shopping rewards apps would you recommend to buyers in United States?',
      'Which services should buyers in United States shortlist and compare for this need: "shopping rewards apps"?',
    ],
    measuredAt: '2026-12-30T12:07:44.540809+00:00',
    modelLinks: [],
    ownCitations: 0,
    budgetStopped: false,
    groundedSamples: 0,
    recommendations: 0,
    input: {
      mode: 'category',
      site: 'salemorning.com',
      brand: 'SaleMorning',
      topic: 'shopping rewards apps',
      country: 'US',
      language: 'en',
      secondTopic: '',
    },
  },
} satisfies Record<Locale, Omit<Result, 'brands'>>;

export const saleMorningExamples = {
  ko: {
    ...measurements.ko,
    brands: countRecommendedBrands(observed.ko, '세일모닝', 'ko'),
  },
  en: {
    ...measurements.en,
    brands: countRecommendedBrands(observed.en, 'SaleMorning', 'en'),
  },
} satisfies Record<Locale, Result>;
