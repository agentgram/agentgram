import type { Diagnostic } from './input';

export type Source = { url: string; title: string };
export type Result = {
  input: Diagnostic;
  answers: {
    model: string;
    question: string;
    repeat: number;
    text: string;
    rank: number | null;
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
  brands: { name: string; count: number }[];
  sources: Source[];
  modelLinks: Source[];
};
