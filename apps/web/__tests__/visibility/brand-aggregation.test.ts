import { describe, expect, it } from 'vitest';
import { countNamedBrands } from '@/lib/visibility/brand-aggregation';
import { saleMorningExamples } from '@/lib/visibility/examples';

const count = (answers: Parameters<typeof countNamedBrands>[0]) =>
  countNamedBrands(answers, '세일모닝', 'ko');

describe('brand counts from answer text', () => {
  it('matches a hand count of the stored SaleMorning answers', () => {
    const [knowledge, web] = saleMorningExamples.ko.channels ?? [];
    const named = (data: typeof web) =>
      Object.fromEntries(data.brands.map(({ name, count }) => [name, count]));
    expect(named(knowledge)).toMatchObject({ 토스: 7, 샵백: 5 });
    expect(named(web)).toMatchObject({ 캐시워크: 3, 토스: 3 });
    for (const name of ['경유몰', '모아페이', '시럽', '알뜰리', '토스쇼핑'])
      expect({ ...named(knowledge), ...named(web) }).not.toHaveProperty(name);
  });

  it('uses the closing list only to find names', () => {
    expect(
      count([
        { text: '샵백을 많이 씁니다.', names: ['1위: **샵백 (ShopBack)**'] },
        { text: 'ShopBack도 있습니다.', names: [] },
        { text: '여러 앱이 있습니다.', names: ['샵백', '모아페이'] },
      ])
    ).toEqual([{ name: '샵백', count: 2 }]);
  });

  it('ignores addresses, citation links and the measured brand', () => {
    const link = '([toss.im](https://toss.im))';
    const text = `세일모닝은 새 앱입니다. ${link} https://toss.im/shop`;
    const start = text.indexOf(link);
    expect(
      count([
        {
          text,
          names: ['토스', '세일모닝'],
          citations: [{ start, end: start + link.length }],
        },
      ])
    ).toEqual([]);
  });

  it('does not find a Latin name inside another word', () => {
    expect(count([{ text: 'Prefetch it.', names: ['Fetch'] }])).toEqual([]);
  });
});

it('keeps a prompted rival distinct from another product and excludes subject aliases', () => {
  expect(
    countNamedBrands(
      [
        {
          text: 'BlueSprig, 솔싹 ERP, MintBud and MintBud Plus',
          names: ['BlueSprig', '솔싹 ERP', '솔싹', 'MintBud', 'MintBud Plus'],
        },
      ],
      '블루싹',
      'ko',
      { aliases: ['BlueSprig'], questions: ['Compare MintBud'] }
    )
  ).toEqual(
    expect.arrayContaining([
      { name: '솔싹', count: 1 },
      { name: 'MintBud', count: 1, prompted: true },
      { name: 'MintBud Plus', count: 1 },
    ])
  );
  expect(
    countNamedBrands(
      [{ text: 'BlueSprig', names: ['BlueSprig'] }],
      '블루싹',
      'ko',
      { aliases: ['BlueSprig'] }
    )
  ).toEqual([]);
});

it('groups reviewed product variants once per answer and catches aliases from questions', () => {
  const counts = countNamedBrands(
    [
      {
        text: 'Rosefin and Rosefin Engage',
        names: ['Rosefin Engage', 'Rosefin'],
      },
      { text: '로즈핀', names: [] },
    ],
    'Testberry',
    'ko',
    {
      competitors: [{ name: 'Rosefin', aliases: ['Rosefin Engage', '로즈핀'] }],
      questions: ['로즈핀 대안은?'],
    }
  );
  expect(counts).toEqual([{ name: 'Rosefin', count: 2, prompted: true }]);
});

it('keeps distinct product punctuation and uses explicit aliases to merge names', () => {
  const answers = [
    { text: 'Mint-Leaf and MintLeaf', names: ['Mint-Leaf', 'MintLeaf'] },
  ];
  expect(countNamedBrands(answers, 'Bluefern', 'en')).toHaveLength(2);
  expect(
    countNamedBrands(answers, 'Bluefern', 'en', {
      competitors: [{ name: 'MintLeaf', aliases: ['Mint-Leaf'] }],
    })
  ).toEqual([{ name: 'MintLeaf', count: 1 }]);
});
