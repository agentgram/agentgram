import { describe, expect, it } from 'vitest';
import { buyerQuestions } from '@/lib/visibility/questions';

import { diagnosticInput, inquiryInput } from '@/lib/visibility/input';
import { saleMorningExamples } from '@/lib/visibility/examples';
import { locales, messages } from '@/lib/visibility/messages';

const sample = {
  brand: 'SaleMorning',
  site: 'https://salemorning.com',
  topic: 'Shopping rewards',
  mode: 'category',
  language: 'en',
  country: 'KR',
};

describe('visibility contracts', () => {
  it('accepts language and country independently and normalizes the site', () => {
    expect(
      diagnosticInput.parse({ ...sample, site: 'salemorning.com' }).site
    ).toBe('salemorning.com');
  });

  it('rejects unsupported markets, empty queries, and non-web sites', () => {
    for (const invalid of [
      { country: 'ZZ' },
      { language: 'zz' },
      { topic: ' ' },
      { site: 'javascript:alert(1)' },
      { site: 'https://user:pass@example.com' },
    ]) {
      expect(diagnosticInput.safeParse({ ...sample, ...invalid }).success).toBe(
        false
      );
    }
  });

  it('requires explicit inquiry consent and a valid email', () => {
    const input = {
      brand: 'Test',
      name: 'Test',
      email: 'case@example.com',
      consent: true,
      requestId: 'c2cd108c-db47-4174-999d-1bcd3c39cc48',
      language: 'en',
    };
    expect(inquiryInput.safeParse(input).success).toBe(true);
    expect(inquiryInput.safeParse({ ...input, consent: false }).success).toBe(
      false
    );
    expect(inquiryInput.safeParse({ ...input, email: 'invalid' }).success).toBe(
      false
    );
  });

  it('keeps every supported translation complete', () => {
    const englishKeys = Object.keys(messages.en).sort();
    for (const translation of Object.values(messages)) {
      expect(Object.keys(translation).sort()).toEqual(englishKeys);
      expect(
        Object.values(translation).every((value) => value.trim().length > 0)
      ).toBe(true);
    }
  });
});

describe('buyer questions', () => {
  it('uses locally phrased discovery and comparison questions', () => {
    expect(
      buyerQuestions(
        diagnosticInput.parse({
          ...sample,
          topic: 'expense management software',
          country: 'US',
          language: 'en',
        })
      )
    ).toEqual([
      'What are the best options for expense management software in the United States?',
      'How do the top options for expense management software in the United States compare on price and features?',
    ]);
  });
});

describe('measured example', () => {
  it('shows real answers to the questions the diagnostic asks today', () => {
    for (const locale of locales) {
      const example = saleMorningExamples[locale];
      expect(example.questions).toEqual(buyerQuestions(example.input));
      expect(example.channels?.map((data) => data.channel)).toEqual([
        'knowledge',
        'web',
      ]);
      for (const data of example.channels ?? []) {
        expect(data.answers).toHaveLength(data.samples);
        expect(data.brands.length).toBeGreaterThan(0);
      }
    }
  });
});

it('validates optional aliases, extra hosts and excluded path boundaries', () => {
  const input = diagnosticInput.parse({
    ...sample,
    aliases: 'Fern, 푸른솔',
    extraSites: 'www.docs.fern.example',
    excludedPaths: 'https://docs.fern.example/guest/',
  });
  expect(input.aliases).toEqual(['Fern', '푸른솔']);
  expect(input.extraSites).toEqual(['docs.fern.example']);
  expect(input.excludedPaths).toEqual(['docs.fern.example/guest']);
  expect(diagnosticInput.parse(input)).toEqual(input);
  expect(
    diagnosticInput.safeParse({ ...sample, aliases: Array(11).fill('Fern') })
      .success
  ).toBe(false);
});
