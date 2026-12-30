import type { Locale } from './messages';

const brandAliases = [
  { keys: ['샵백', '샵백코리아', 'ShopBack'], ko: '샵백', en: 'ShopBack' },
  {
    keys: ['엘포인트', 'L.POINT', '롯데멤버스 엘포인트'],
    ko: '엘포인트',
    en: 'L.POINT',
  },
  { keys: ['캐시워크', 'Cashwalk'], ko: '캐시워크', en: 'Cashwalk' },
  {
    keys: [
      'OK캐쉬백',
      'OK캐시백',
      '오케이캐쉬백',
      '오케이캐시백',
      'OK Cashbag',
    ],
    ko: 'OK캐쉬백',
    en: 'OK Cashbag',
  },
  {
    keys: ['네이버페이', '네이버 페이', 'Naver Pay'],
    ko: '네이버페이',
    en: 'Naver Pay',
  },
  { keys: ['토스', 'Toss'], ko: '토스', en: 'Toss' },
  { keys: ['Fetch', 'Fetch Rewards'], ko: 'Fetch', en: 'Fetch' },
  { keys: ['Honey', 'PayPal Honey'], ko: 'PayPal Honey', en: 'PayPal Honey' },
  {
    keys: ['세일모닝', 'SaleMorning', 'Sale Morning'],
    ko: '세일모닝',
    en: 'SaleMorning',
  },
];

const keyOf = (label: string) =>
  label.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const aliases = new Map(
  brandAliases.flatMap((alias) =>
    alias.keys.map((name) => [keyOf(name), alias] as const)
  )
);

function brandLabel(raw: string) {
  return (
    raw
      .normalize('NFKC')
      .replace(/[\u200b-\u200d\ufeff*_\x60]/g, '')
      .trim()
      .replace(
        /^(?:[-•]\s+)?(?:(?:rank\s*|#\s*)\d+\s*[:.)-]?|\d+\s*위\s*[:.)-]?|\d+[.)]\s+)\s*/i,
        ''
      )
      .split(/\s*\(|\s+[-–—]\s+|:\s+/u, 1)[0]
      ?.trim() ?? ''
  );
}

function identity(raw: string, locale: Locale) {
  const name = brandLabel(raw);
  const key = keyOf(name);
  const match = aliases.get(key);
  return {
    key: match ? keyOf(match.en) : key,
    label: match ? (locale === 'ko' ? match.ko : match.en) : name,
  };
}

export function countRecommendedBrands(
  responses: readonly unknown[],
  subject: string,
  locale: Locale
) {
  const subjectKey = identity(subject, locale).key;
  const counts = new Map<string, { name: string; count: number }>();
  for (const response of responses) {
    if (!Array.isArray(response)) continue;
    const seen = new Set<string>();
    for (const item of response) {
      if (typeof item !== 'string') continue;
      const { key, label } = identity(item, locale);
      if (!key || key === subjectKey || seen.has(key)) continue;
      seen.add(key);
      const existing = counts.get(key);
      if (existing) existing.count++;
      else counts.set(key, { name: label, count: 1 });
    }
  }
  return [...counts.values()]
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, locale))
    .slice(0, 12);
}
