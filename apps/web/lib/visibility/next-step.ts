import type { countries } from './input';
import type { ReportChannel } from './result';

export type StepCounts = {
  samples: number;
  mentions: number;
  recommendations: number;
  groundedSamples: number;
  ownCitations: number;
};
export type StepInput = StepCounts & {
  channel: ReportChannel;
  // Mentions per question. Older saved results do not carry them.
  questions?: { text: string; samples: number; mentions: number }[];
};
export type StepKind = 'access' | 'citation' | 'facts' | 'recommend' | 'verify';
export type NextStep = {
  kind: StepKind;
  count: number;
  total: number;
  question?: string;
  evidence: { title: string; url: string }[];
};

const MINIMUM_SAMPLES = 5;
const googleGuide = {
  title: 'Google Search Central',
  url: 'https://developers.google.com/search/docs/fundamentals/ai-optimization-guide',
};
const openAiCrawlers = {
  title: 'OpenAI crawlers',
  url: 'https://platform.openai.com/docs/bots',
};
const naverGuide = {
  title: '네이버 서치어드바이저',
  url: 'https://searchadvisor.naver.com/guide/seo-basic-intro',
};
const geoPaper = {
  title: 'GEO, KDD 2024',
  url: 'https://arxiv.org/abs/2311.09735',
};
const verifiabilityPaper = {
  title: 'Evaluating Verifiability in Generative Search Engines, 2023',
  url: 'https://arxiv.org/abs/2304.09848',
};

function stepFor(
  data: StepInput,
  country: (typeof countries)[number]
): NextStep | null {
  if (data.samples < MINIMUM_SAMPLES) return null;
  const access = [
    googleGuide,
    openAiCrawlers,
    ...(country === 'KR' ? [naverGuide] : []),
  ];
  if (!data.mentions && !data.ownCitations)
    return { kind: 'access', count: 0, total: data.samples, evidence: access };
  if (
    data.channel === 'web' &&
    data.groundedSamples >= MINIMUM_SAMPLES &&
    !data.ownCitations
  )
    return {
      kind: 'citation',
      count: data.mentions,
      total: data.samples,
      evidence: access,
    };
  const missing = data.questions?.find(
    (item) => item.samples >= MINIMUM_SAMPLES && !item.mentions
  );
  if (missing)
    return {
      kind: 'facts',
      count: 0,
      total: missing.samples,
      question: missing.text,
      evidence: [geoPaper],
    };
  if (data.recommendations < data.mentions)
    return {
      kind: 'recommend',
      count: data.recommendations,
      total: data.mentions,
      evidence: [geoPaper],
    };
  if (data.ownCitations)
    return {
      kind: 'verify',
      count: data.ownCitations,
      total: data.groundedSamples,
      evidence: [verifiabilityPaper],
    };
  return null;
}

/** One step backed by published evidence, or null when the result supports none. */
export function nextStepFor(
  channels: StepInput[],
  country: (typeof countries)[number]
): NextStep | null {
  // Live search reflects changes to a site sooner than what a model already knows.
  const ordered = [...channels].sort(
    (a, b) => Number(b.channel === 'web') - Number(a.channel === 'web')
  );
  for (const channel of ordered) {
    const step = stepFor(channel, country);
    if (step) return step;
  }
  return null;
}
