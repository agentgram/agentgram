import type { Locale } from './messages';

type Rival = { name: string; aliases?: string[] };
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
  {
    keys: ['토스', 'Toss', '토스쇼핑', '토스페이', 'Toss Pay'],
    ko: '토스',
    en: 'Toss',
  },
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

function identity(raw: string, locale: Locale, rivals: Rival[] = []) {
  const rawName = brandLabel(raw);
  const registered = rivals.find((rival) =>
    [rival.name, ...(rival.aliases ?? [])].some(
      (form) => fold(form) === fold(rawName)
    )
  );
  if (registered)
    return {
      key: fold(registered.name),
      label: registered.name,
      forms: [registered.name, ...(registered.aliases ?? [])],
    };

  // ERP is a category. Keep editions, versions and product names separate.
  const name = rawName.replace(/(?<=[가-힣])\s*ERP$/iu, '');
  const key = keyOf(name);
  const match = aliases.get(key);
  return {
    key: match ? fold(match.en) : key ? fold(name) : '',
    label: match ? (locale === 'ko' ? match.ko : match.en) : name,
    forms: match ? match.keys : [name],
  };
}

export type NamedAnswer = {
  text: string;
  citations?: { start: number; end: number }[] | null;
  // Names from the model's closing list, which readers do not see.
  names: unknown;
};

const fold = (value: string) => value.normalize('NFKC').toLowerCase();

/** What a reader sees as prose. An address or a citation link is not a mention. */
function body({ text, citations }: NamedAnswer) {
  // Offsets count Unicode code points.
  const characters = [...text];
  for (const { start, end } of [...(citations ?? [])].sort(
    (a, b) => b.start - a.start
  ))
    if (characters.slice(start, end).join('').includes(']('))
      characters.splice(start, end - start);
  return fold(characters.join('').replace(/https?:\/\/[^\s)\]]+/gu, ' '));
}

function appears(form: string, text: string) {
  const name = fold(form).trim();
  if (!name) return false;
  const pattern = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // Korean particles follow a name directly, so only its start is bounded.
  return (
    /[가-힣]/.test(name)
      ? new RegExp(`(?<![가-힣a-z0-9])${pattern}`, 'u')
      : new RegExp(`(?<![a-z0-9])${pattern}(?![a-z0-9])`, 'u')
  ).test(text);
}

/** Counts answers whose visible text names a brand. The closing lists only suggest names. */
export function countNamedBrands(
  answers: readonly NamedAnswer[],
  subject: string,
  locale: Locale,
  options: {
    aliases?: string[];
    questions?: string[];
    competitors?: Rival[];
  } = {}
) {
  const subjects = new Set(
    [subject, ...(options.aliases ?? [])].map(
      (name) => identity(name, locale).key
    )
  );
  const candidates = new Map<string, { name: string; forms: Set<string> }>();
  // Registered competitors can appear in prose even if the recommendation list skips them.
  const suggested = [
    ...answers.map(({ names }) => names),
    options.competitors?.map(({ name }) => name),
  ];
  for (const names of suggested) {
    if (!Array.isArray(names)) continue;
    for (const item of names) {
      if (typeof item !== 'string') continue;
      const { key, label, forms } = identity(item, locale, options.competitors);
      if (
        !key ||
        subjects.has(key) ||
        forms.some((form) => subjects.has(identity(form, locale).key))
      )
        continue;
      const candidate = candidates.get(key) ?? {
        name: label,
        forms: new Set(),
      };
      forms.forEach((form) => candidate.forms.add(form));
      candidates.set(key, candidate);
    }
  }
  const texts = answers.map(body);
  const questions = (options.questions ?? []).map(fold);
  return [...candidates.values()]
    .map(({ name, forms }) => ({
      name,
      ...(questions.some((question) =>
        [...forms].some((form) => appears(form, question))
      )
        ? { prompted: true }
        : {}),
      count: texts.filter((text) =>
        [...forms].some((form) => appears(form, text))
      ).length,
    }))
    .filter(({ count }) => count > 0)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, locale))
    .slice(0, 12);
}
