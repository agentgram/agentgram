const en = {
  nativeName: 'English',
  marketQuestion: 'Answer for buyers in {market}. {topic}',
  categoryQuestion: 'What are the best options for {topic} in {market}?',
  comparisonQuestion:
    'How do the top options for {topic} in {market} compare on price and features?',
  title: 'Does AI recommend your software in Korea and the US?',
  description:
    'Test two buyer questions five times per model. See how often your brand appears, which competitors come up, and which links the models provide.',
  pricingTitle: 'Weekly AI visibility reports',
  pricingDescription:
    'Track the same questions each week and see what changes in brand mentions, competitors and sources.',
  review: 'Review questions',
  edit: 'Edit inputs',
  industry: 'Industry or buying need',
  already_measured:
    'This domain already has a diagnostic for this market and answer language. Reopen the saved result or submit the same inputs.',
  original: 'Model answers',
  channelsPreparing: 'Live web search is reported separately when available.',
  resultTitle: 'Your visibility report',
  knowledgeTitle: 'What AI already knows',
  webTitle: 'Live web search',
  searches: 'Recorded billable searches',
  smallSample:
    'Five repeats per question and model are a small sample. Treat these counts as a snapshot.',
  nextStep: 'One thing to try',
  nextEvidence:
    '{competitor} appeared in {count} of {total} answers. {brand} did not appear in this sample.',
  nextAction:
    'Publish a short page that explains how your offer meets the need in one of these questions.',
  rank: 'Explicit recommendation rank',
  share: 'Open this result with a private link',
  diagnosis: 'Free diagnostic',
  weekly: 'Weekly reports',
  example: 'Measured example',
  brand: 'Brand name',
  site: 'Website',
  topic: 'Category or customer question',
  category: 'Category',
  question: 'Customer question',
  language: 'Answer language',
  country: 'Search country',
  KR: 'South Korea',
  US: 'United States',
  JP: 'Japan',
  GB: 'United Kingdom',
  CA: 'Canada',
  AU: 'Australia',
  run: 'Run free diagnostic',
  waiting: 'Your diagnostic is queued.',
  measuring: 'The model is answering your question.',
  invalid: 'Check the highlighted form fields and try again.',
  rate_limited: 'You have used today’s three requests.',
  daily_limit: 'Today’s diagnostics are full. Try again tomorrow (Korea time).',
  unavailable: 'Diagnostics are temporarily unavailable. Try again later.',
  failed: 'We couldn’t collect a valid answer. Try again later.',
  disconnect: 'The connection was interrupted. Try again in a moment.',
  scope:
    'This baseline uses model API answers without live search. It may differ from consumer AI search. Enter public brand information only.',
  unverified: 'Links supplied by the model, without independent verification',
  citationUnavailable: 'Live citations were not measured.',
  secondTopic: 'Second question (optional)',
  recommendation: 'Answers recommending the brand',
  ownCitation: 'Answers citing the brand website',
  valid: 'Valid answers',
  mention: 'Answers mentioning the brand',
  competitors: 'Other brands named',
  sources: 'Sources cited',
  none: 'None observed in this sample.',
  model: 'Model',
  measured: 'Measured at',
  prompt: 'Question asked',
  methodology:
    'We repeat two questions five times with each of two models. Mention, recommendation, and first-party citation rates use only valid answers.',
  market: 'Market',
  report: 'Ask about a paid weekly report',
  contact:
    'Share what you want to track. We’ll reply by email to discuss scope and pricing.',
  name: 'Contact name',
  email: 'Work email',
  phone: 'Phone (optional)',
  optionalSite: 'Website (optional)',
  message: 'What would you like to track? (optional)',
  consent:
    'I agree that AgentGram may collect the details above to respond to this inquiry and use them for follow-up on the report.',
  privacyDetails:
    'AgentGram collects your contact name, company, email, and any optional details you provide so we can answer your report inquiry.',
  privacyChoice:
    'You can use the free diagnostic without providing contact details. Leave optional contact fields blank if they are unnecessary for your inquiry.',
  privacy: 'Privacy policy',
  send: 'Send inquiry',
  sent: 'Inquiry received',
  sending: 'Sending…',
  brandPlaceholder: 'e.g. SaleMorning',
  sitePlaceholder: 'salemorning.com',
  topicPlaceholder: 'e.g. shopping rewards apps',
  legacy: 'Account and billing',
};

type Messages = Record<keyof typeof en, string>;

export const messages = {
  en,
  ko: {
    nativeName: '한국어',
    marketQuestion: '{market} 고객 기준으로 답하세요. {topic}',
    categoryQuestion:
      '{market}에서 {topic} 추천해 주세요. 많이 쓰는 선택지는 뭐가 있나요?',
    comparisonQuestion:
      '{market}에서 {topic} 고를 때 비용과 기능을 어떻게 비교하면 좋을까요?',
    title: '한국과 미국에서 AI가 우리 서비스를 추천할까요?',
    description:
      '구매 질문 두 개를 모델별로 다섯 번씩 묻습니다. 우리 브랜드가 얼마나 자주 언급되는지, 어떤 경쟁사가 함께 나오고 어떤 링크를 제시하는지 확인하세요.',
    pricingTitle: 'AI 검색 노출 주간 리포트',
    pricingDescription:
      '매주 같은 질문으로 측정해 브랜드 언급, 경쟁사, 인용 출처의 변화를 확인하세요.',
    review: '측정 질문 확인',
    edit: '입력 수정',
    industry: '업종 또는 구매 목적',
    already_measured:
      '이 도메인은 해당 시장과 답변 언어로 이미 진단했습니다. 저장한 결과 주소를 열거나 동일한 입력으로 요청해 주세요.',
    original: '모델 답변 원문',
    channelsPreparing:
      '실시간 웹 검색 측정이 가능한 경우 결과를 따로 표시합니다.',
    resultTitle: '브랜드 노출 진단 결과',
    knowledgeTitle: 'AI가 이미 알고 있는 정도',
    webTitle: '실시간 웹 검색',
    searches: '확인된 과금 검색 횟수',
    smallSample:
      '질문과 모델당 5회 반복은 작은 표본입니다. 이 숫자는 이번 측정의 결과로 봐 주세요.',
    nextStep: '다음에 해볼 일',
    nextEvidence:
      '{competitor}은(는) 유효 응답 {total}개 중 {count}개에 나왔고, {brand}은(는) 이번 표본에 나오지 않았습니다.',
    nextAction:
      '측정 질문 중 하나를 골라, 그 요구를 우리 서비스가 어떻게 충족하는지 설명하는 짧은 페이지를 공개해 보세요.',
    rank: '답변에 명시된 추천 순위',
    share: '비공개 주소에서 결과 다시 열기',
    diagnosis: '무료 진단',
    weekly: '주간 리포트',
    example: '실제 측정 예시',
    brand: '브랜드명',
    site: '웹사이트',
    topic: '업종 또는 고객 질문',
    category: '업종',
    question: '직접 질문',
    language: '답변 언어',
    country: '검색 대상 국가',
    KR: '대한민국',
    US: '미국',
    JP: '일본',
    GB: '영국',
    CA: '캐나다',
    AU: '호주',
    run: '무료 진단 시작',
    waiting: '진단을 접수했습니다.',
    measuring: '모델에 질문을 보내고 있습니다.',
    invalid: '입력 항목을 확인한 뒤 다시 시도해 주세요.',
    rate_limited: '오늘 이 접속 환경에서 진단 요청 3회를 모두 사용했습니다.',
    daily_limit: '오늘 마감입니다. 한국 시간 기준 내일 다시 시도해 주세요.',
    unavailable:
      '지금은 진단을 실행할 수 없습니다. 잠시 후 다시 시도해 주세요.',
    failed: '유효한 답변을 얻지 못했습니다. 잠시 후 다시 시도해 주세요.',
    disconnect: '연결이 끊겼습니다. 잠시 후 다시 시도해 주세요.',
    scope:
      '실시간 검색 없이 모델 API 답변을 측정합니다. 실제 AI 검색 화면의 결과와 다를 수 있습니다. 공개 가능한 브랜드 정보만 입력해 주세요.',
    unverified: '모델이 답변에 제시한 미검증 링크',
    citationUnavailable: '실시간 검색 인용은 미측정입니다.',
    secondTopic: '두 번째 질문 (선택)',
    recommendation: '브랜드를 추천한 답변',
    ownCitation: '자사 웹사이트를 인용한 답변',
    valid: '유효 응답',
    mention: '브랜드를 언급한 답변',
    competitors: '함께 나온 브랜드',
    sources: '인용 출처',
    none: '이 표본에서 확인되지 않았습니다.',
    model: '측정 모델',
    measured: '측정 시각',
    prompt: '측정 질문',
    methodology:
      '질문 두 개를 두 모델에 다섯 번씩 묻습니다. 언급률, 추천률, 자사 도메인 인용률은 각각 유효 답변만 분모로 삼습니다.',
    market: '측정 기준',
    report: '유료 주간 리포트 문의',
    contact:
      '측정하고 싶은 내용을 알려 주세요. 범위와 비용을 이메일로 안내합니다.',
    name: '담당자명',
    email: '업무 이메일',
    phone: '전화번호 (선택)',
    optionalSite: '웹사이트 (선택)',
    message: '측정하고 싶은 내용 (선택)',
    consent:
      '문의 답변을 위해 위 정보를 수집하고 리포트 상담 후속 안내에 사용하는 데 동의합니다.',
    privacyDetails:
      'AgentGram은 주간 리포트 문의에 답변하기 위해 담당자명, 회사명, 이메일과 직접 입력하신 선택 정보를 수집합니다.',
    privacyChoice:
      '무료 진단에는 연락처가 필요하지 않습니다. 상담에 필요하지 않은 선택 항목은 비워 두셔도 됩니다.',
    privacy: '개인정보 처리방침',
    send: '문의 보내기',
    sent: '문의가 접수되었습니다',
    sending: '보내는 중…',
    brandPlaceholder: '예. 세일모닝',
    sitePlaceholder: 'salemorning.com',
    topicPlaceholder: '예. 쇼핑 리워드 앱',
    legacy: '계정 및 결제',
  },
} satisfies Record<string, Messages>;

export type Locale = keyof typeof messages;
export const locales = Object.keys(messages) as [Locale, ...Locale[]];
export const languageNames = Object.fromEntries(
  locales.map((locale) => [locale, messages[locale].nativeName])
) as Record<Locale, string>;
export const defaultLocale: Locale = 'ko';
export const isLocale = (value: string): value is Locale =>
  Object.hasOwn(messages, value);
