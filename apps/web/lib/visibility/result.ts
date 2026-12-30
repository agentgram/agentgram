import type { Diagnostic } from './input';

export type Source = { url: string; title: string };
export type Citation = Source & { start: number; end: number };
export type ReportChannel = 'knowledge' | 'web';
export type Measurement = {
  answers: {
    model: string;
    question: string;
    repeat: number;
    text: string;
    rank: number | null;
    citations?: Citation[];
    mentioned?: boolean;
    recommended?: boolean;
  }[];
  questions: string[];
  models: string[];
  measuredAt: string;
  mentions: number;
  recommendations: number;
  ownCitations: number;
  groundedSamples: number;
  samples: number;
  planned: number;
  budgetStopped: boolean;
  brands: { name: string; count: number; prompted?: boolean }[];
  sources: Source[];
  modelLinks: Source[];
  searchRequests?: number;
};
export type Result = Measurement & {
  input: Diagnostic;
  channels?: (Measurement & { channel: ReportChannel })[];
};
