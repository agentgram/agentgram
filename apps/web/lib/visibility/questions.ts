import type { Diagnostic } from './input';
import { messages } from './messages';

export function buyerQuestions(input: Diagnostic): [string, string] {
  const copy = messages[input.language];
  const fill = (template: string, topic: string) =>
    template.replace(/\{(market|topic)\}/g, (_match, field) =>
      field === 'market' ? copy[input.country] : topic
    );
  const first = fill(
    input.mode === 'question' ? copy.marketQuestion : copy.categoryQuestion,
    input.topic
  );
  const second = input.secondTopic
    ? fill(copy.marketQuestion, input.secondTopic)
    : fill(copy.comparisonQuestion, input.topic);
  return [first, second];
}
