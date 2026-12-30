import type { Diagnostic } from './input';

const markets = {
  KR: ['대한민국', 'South Korea'],
  US: ['미국', 'United States'],
  JP: ['일본', 'Japan'],
  GB: ['영국', 'United Kingdom'],
  CA: ['캐나다', 'Canada'],
  AU: ['호주', 'Australia'],
};

export function buyerQuestions(input: Diagnostic): [string, string] {
  const ko = input.language === 'ko';
  const market = markets[input.country][ko ? 0 : 1];
  const topic = input.topic;
  const prompt = (question: string) =>
    ko
      ? `${market} 고객 기준으로 답하세요. ${question}`
      : `Answer for buyers in ${market}. ${question}`;
  const first =
    input.mode === 'question'
      ? prompt(topic)
      : ko
        ? `${market} 고객에게 추천할 만한 ${topic} 서비스는 무엇인가요?`
        : `Which ${topic} services would you recommend to buyers in ${market}?`;
  const second = input.secondTopic
    ? prompt(input.secondTopic)
    : ko
      ? `${market} 고객이 다음 요구에 맞는 서비스를 비교할 때 어떤 선택지를 추천하나요? "${topic}"`
      : `Which services should buyers in ${market} shortlist and compare for this need: "${topic}"?`;
  return [first, second];
}
