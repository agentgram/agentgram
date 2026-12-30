import { describe, expect, it } from 'vitest';
import { countRecommendedBrands } from '@/lib/visibility/brand-aggregation';
import observations from '@/lib/visibility/sample-recommendations.json';

describe('brand aggregation across stored SaleMorning observations', () => {
  it('combines Korean names while removing ranks and descriptive text', () => {
    const brands = countRecommendedBrands(observations.ko, '세일모닝', 'ko');
    expect(brands).toContainEqual({ name: '샵백', count: 14 });
    expect(brands).toContainEqual({ name: 'OK캐쉬백', count: 11 });
    expect(brands).toContainEqual({ name: '캐시워크', count: 4 });
    expect(
      brands.some(({ name }) =>
        /\d위|ShopBack|샵백코리아|오케이캐쉬백|[()]/i.test(name)
      )
    ).toBe(false);
  });

  it('combines English rank variants and aliases while retaining the brand text', () => {
    const brands = countRecommendedBrands(observations.en, 'SaleMorning', 'en');
    expect(brands).toContainEqual({ name: 'Rakuten', count: 20 });
    expect(brands).toContainEqual({ name: 'Fetch', count: 19 });
    expect(
      brands.some(({ name }) => /rank|by PayPal|Fetch Rewards/.test(name))
    ).toBe(false);
  });

  it('counts a brand once per response and filters the requested brand', () => {
    expect(
      countRecommendedBrands(
        [
          ['1위: **샵백 (ShopBack)**', '샵백코리아', '샵백', '세일모닝'],
          ['샵백'],
        ],
        '세일모닝',
        'ko'
      )
    ).toEqual([{ name: '샵백', count: 2 }]);
  });
});
