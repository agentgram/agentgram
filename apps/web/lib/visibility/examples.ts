import type { Locale } from './messages';
import type { Result } from './result';

export const saleMorningExamples = {
  ko: {
    input: {
      mode: 'category',
      site: 'salemorning.com',
      brand: '세일모닝',
      topic: '쇼핑 리워드 앱',
      country: 'KR',
      language: 'ko',
      secondTopic: '',
    },
    brands: [
      {
        name: '토스',
        count: 10,
      },
      {
        name: '캐시워크',
        count: 8,
      },
      {
        name: '네이버페이',
        count: 6,
      },
      {
        name: '샵백코리아',
        count: 4,
      },
      {
        name: '2위: 샵백 (해외 직구 및 국내 오픈마켓 캐시백 특화)',
        count: 2,
      },
      {
        name: '1위 네이버페이',
        count: 1,
      },
      {
        name: '1위: OK캐쉬백 (국내 최대 규모의 포인트 통합 플랫폼)',
        count: 1,
      },
      {
        name: '1위: OK캐쉬백 (국내 최대 범용성 및 다양한 제휴 쇼핑몰)',
        count: 1,
      },
      {
        name: '1위: OK캐쉬백 (범용성과 제휴 가맹점이 가장 많음)',
        count: 1,
      },
      {
        name: '1위: OK캐쉬백 (범용적인 사용처와 강력한 적립 제휴)',
        count: 1,
      },
      {
        name: '1위: OK캐쉬백 - 가장 오래된 역사와 방대한 제휴처를 보유한 통합 마일리지 서비스',
        count: 1,
      },
      {
        name: '1위: 네이버페이 (쇼핑 결제 및 적립 접근성 최상)',
        count: 1,
      },
    ],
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
    measuredAt: '2026-12-30T11:53:32.852167+00:00',
    modelLinks: [],
    ownCitations: 0,
    budgetStopped: false,
    groundedSamples: 0,
    recommendations: 0,
  },
  en: {
    input: {
      mode: 'category',
      site: 'salemorning.com',
      brand: 'SaleMorning',
      topic: 'shopping rewards apps',
      country: 'US',
      language: 'en',
      secondTopic: '',
    },
    brands: [
      {
        name: 'Ibotta',
        count: 9,
      },
      {
        name: 'Rakuten',
        count: 9,
      },
      {
        name: 'Rank 2: Ibotta',
        count: 9,
      },
      {
        name: 'Rank 1: Rakuten',
        count: 7,
      },
      {
        name: 'Fetch',
        count: 5,
      },
      {
        name: 'Fetch Rewards',
        count: 4,
      },
      {
        name: 'Rank 3: Honey',
        count: 4,
      },
      {
        name: 'Rank 3: Fetch',
        count: 3,
      },
      {
        name: 'Rank 4: Fetch Rewards',
        count: 3,
      },
      {
        name: 'Rank 1: Rakuten (formerly Ebates)',
        count: 2,
      },
      {
        name: 'Rank 3: Fetch Rewards',
        count: 2,
      },
      {
        name: 'Rank 4: Honey (by PayPal)',
        count: 2,
      },
    ],
    models: ['gemini-3.1-flash-lite', 'gemini-3.5-flash-lite'],
    answers: [],
    planned: 20,
    samples: 20,
    sources: [],
    mentions: 0,
    questions: [
      'Which shopping rewards apps services would you recommend to buyers in United States?',
      'Which services should buyers in United States shortlist and compare for this need: "shopping rewards apps"?',
    ],
    measuredAt: '2026-12-30T11:54:19.402267+00:00',
    modelLinks: [],
    ownCitations: 0,
    budgetStopped: false,
    groundedSamples: 0,
    recommendations: 0,
  },
} satisfies Record<Locale, Result>;
