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
  original: 'Open all {count} model answers',
  resultTitle: 'Your visibility report',
  knowledgeTitle: 'What AI already knows',
  webTitle: 'When AI searches the web',
  smallSample:
    'Five repeats per question and model are a small sample. Treat these counts as a snapshot. Counts are answers whose text names the brand. Recommended means the model also chose that brand as a pick.',
  nextStep: 'One thing to try',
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
    'We measure model API answers in two ways and report them separately: what the model already knows, and what it answers after searching the web. Consumer AI apps may answer differently. Enter public brand information only.',
  unverified: 'Links supplied by the model, without independent verification',
  citationUnavailable: 'Not applicable without search',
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
    'We ask two questions five times with each of two models. One answers from what it already knows and the other searches the web first. Each rate counts valid answers only, and the two are never added together.',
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
  countRule:
    'Citations include the listed domains and subdomains except the excluded paths. A hosted page can have a different author.',
  countOptions: 'Other names and citation rules (optional)',
  aliases: 'Other names for this brand',
  extraSites: 'Additional domains you own',
  excludedPaths: 'Domains or paths to exclude',
  countHint:
    'Separate entries with commas, up to 10 per field. We count citations on each domain and its subdomains. Exclude hosts or paths with third-party content. Enter public information only.',
  prompted: 'Named in the question',
  sitePlaceholder: 'salemorning.com',
  topicPlaceholder: 'e.g. shopping rewards apps',
  legacy: 'Account and billing',
  evidence: 'Evidence',
  noGuarantee: 'This does not guarantee a recommendation.',
  stepAccess:
    'Check that {site}/robots.txt and any noindex tag allow search crawlers such as Googlebot and OAI-SearchBot.',
  stepAccessWhy:
    '{brand} was mentioned in {count} of {total} answers. AI that searches the web can only use pages its crawler is allowed to read, so this comes first.',
  stepCitation:
    'Check that the pages about your offer on {site} can be crawled and indexed.',
  stepCitationWhy:
    '{brand} was mentioned in {count} of {total} answers, and none cited {site}.',
  stepFacts:
    'Add figures and their sources to the page that answers this question: “{question}”',
  stepFactsWhy:
    '{brand} was mentioned for another question, but in {count} of {total} answers here. In a benchmark study, adding statistics, quotations and sources made a page more visible in generated answers. The effect varied by topic.',
  stepRecommend:
    'On your comparison page, back up price, features and conditions with figures and sources.',
  stepRecommendWhy:
    'Of {total} answers mentioning {brand}, {count} recommended it. In a benchmark study, adding statistics, quotations and sources made a page more visible in generated answers. The effect varied by topic.',
  stepVerify:
    'Open the cited pages and check that prices and features in the answers match them.',
  stepVerifyWhy:
    '{count} of {total} answers cited {site}. Research on AI search found that a cited page does not always support the sentence next to it.',
  weeklyReport: 'Weekly AI visibility report',
  weekOf: 'Week of {date}',
  otherWeeks: 'Weeks',
  sampleData: 'Test data. These numbers were made up to check this screen.',
  thisWeek: 'This week',
  lastWeek: 'Last week',
  change: 'Change',
  points: '{value} pp',
  noPrevious:
    'This is the first comparable measurement. Changes appear after the next one.',
  conditionsChanged:
    'The questions, models or method changed since last week, so the change is left blank.',
  compared: 'Both weeks used the same questions, market and models.',
  weeklySample:
    'Each question is asked five times per model. A few points can move by chance. Counts are answers whose text names the brand. Recommended means the model also chose that brand as a pick.',
  nextMeasurement: 'Next measurement',
  planned: 'Planned for the week of {date}',
  unfinished: '{count} of {total} questions measured so far.',
  notMeasured: 'No answers have been collected for this week yet.',
  byQuestion: 'By question',
  byModel: 'By model',
  trackedCompetitors: 'Competitors',
  mentionShort: 'Mentioned',
  recommendShort: 'Recommended',
  citeShort: 'Cited our site',
  workDone: 'Fixed last week',
  noWorkDone: 'Nothing was recorded.',
  thisWeekAction: 'One thing to do this week',
  noAction: 'This result does not support a specific step yet.',
  item: 'Item',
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
    original: '모델 답변 원문 {count}개 열어 보기',
    resultTitle: '브랜드 노출 진단 결과',
    knowledgeTitle: 'AI가 이미 알고 있는 정도',
    webTitle: 'AI가 검색해서 답할 때',
    smallSample:
      '질문과 모델당 5회 반복은 작은 표본입니다. 이 숫자는 이번 측정의 결과로 봐 주세요. 횟수는 답변 본문에 이름이 나온 답의 수입니다. 추천은 그중 모델이 추천으로 꼽은 답만 셉니다.',
    nextStep: '다음에 해볼 일',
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
      '모델 API 답변을 두 가지로 나눠 잽니다. AI가 이미 알고 있는 정도와 웹을 검색해서 답할 때입니다. 실제 AI 앱의 답과 다를 수 있습니다. 공개 가능한 브랜드 정보만 입력해 주세요.',
    unverified: '모델이 답변에 제시한 미검증 링크',
    citationUnavailable: '검색 없이 답해 해당 없음',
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
      '질문 두 개를 두 모델에 다섯 번씩 묻습니다. 하나는 아는 대로 답하고, 하나는 웹을 검색한 뒤 답합니다. 비율은 유효 답변만으로 계산하고 두 결과를 합치지 않습니다.',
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
    countRule:
      '자사 인용은 등록 도메인과 하위 도메인에서 제외 주소를 뺀 값입니다. 글쓴이를 자동으로 구별할 수 없어 다른 회사의 글도 포함될 수 있습니다.',
    countOptions: '다른 이름과 인용 기준 (선택)',
    aliases: '같은 브랜드의 다른 이름',
    extraSites: '추가 자사 도메인',
    excludedPaths: '제외할 도메인 또는 경로',
    countHint:
      '칸마다 쉼표로 구분해 10개까지 입력하세요. 등록한 도메인과 하위 도메인의 인용을 셉니다. 다른 사람이 올린 글도 포함되므로 해당 주소나 경로를 제외해 주세요.',
    prompted: '질문에 있던 이름',
    sitePlaceholder: 'salemorning.com',
    topicPlaceholder: '예. 쇼핑 리워드 앱',
    legacy: '계정 및 결제',
    evidence: '근거',
    noGuarantee: '추천이나 노출을 보장하지는 않습니다.',
    stepAccess:
      '{site}/robots.txt와 noindex 설정이 Googlebot, OAI-SearchBot 같은 검색 수집기를 막고 있지 않은지 확인해 보세요.',
    stepAccessWhy:
      '유효 응답 {total}개 중 {brand} 언급은 {count}개입니다. 웹을 검색하는 AI는 수집이 허용된 페이지만 쓸 수 있어서 이것부터 확인합니다.',
    stepCitation:
      '{site}에서 서비스를 설명하는 페이지가 수집되고 색인되는지 확인해 보세요.',
    stepCitationWhy:
      '유효 응답 {total}개 중 {brand} 언급은 {count}개인데, {site} 인용은 없습니다.',
    stepFacts:
      '이 질문에 답하는 페이지에 수치와 그 출처를 넣어 보세요. “{question}”',
    stepFactsWhy:
      '다른 질문에는 {brand} 언급이 있지만 이 질문에서는 {total}개 중 {count}개입니다. 한 벤치마크 연구에서 통계, 인용문, 출처를 더한 페이지가 생성형 답변에 더 잘 드러났습니다. 효과는 주제마다 달랐습니다.',
    stepRecommend:
      '비교 페이지의 가격, 기능, 이용 조건에 수치와 출처를 붙여 보세요.',
    stepRecommendWhy:
      '{brand} 언급 답변 {total}개 중 추천은 {count}개입니다. 한 벤치마크 연구에서 통계, 인용문, 출처를 더한 페이지가 생성형 답변에 더 잘 드러났습니다. 효과는 주제마다 달랐습니다.',
    stepVerify:
      '인용된 페이지를 열어 답변에 나온 가격과 기능이 맞는지 확인해 보세요.',
    stepVerifyWhy:
      '답변 {total}개 중 {count}개에 {site} 인용이 있습니다. AI 검색 연구에서 인용된 페이지가 바로 옆 문장을 뒷받침하지 않는 경우가 확인됐습니다.',
    weeklyReport: 'AI 검색 노출 주간 리포트',
    weekOf: '{date} 주',
    otherWeeks: '주 선택',
    sampleData: '시험 자료입니다. 화면을 확인하려고 지어낸 숫자입니다.',
    thisWeek: '이번 주',
    lastWeek: '지난주',
    change: '변화',
    points: '{value}%p',
    noPrevious:
      '비교할 지난주 측정이 없습니다. 다음 측정부터 변화가 표시됩니다.',
    conditionsChanged:
      '지난주와 질문, 모델 또는 측정 방법이 달라 변화량을 비워 두었습니다.',
    compared: '두 주 모두 같은 질문, 시장, 모델로 측정했습니다.',
    weeklySample:
      '질문마다 모델당 5번 묻습니다. 몇 %p 차이는 우연히 생길 수 있습니다. 횟수는 답변 본문에 이름이 나온 답의 수입니다. 추천은 그중 모델이 추천으로 꼽은 답만 셉니다.',
    nextMeasurement: '다음 측정',
    planned: '{date} 주에 측정 예정',
    unfinished: '질문 {total}개 중 {count}개까지 측정했습니다.',
    notMeasured: '이번 주 답변을 아직 모으지 않았습니다.',
    byQuestion: '질문별',
    byModel: '모델별',
    trackedCompetitors: '경쟁사',
    mentionShort: '언급',
    recommendShort: '추천',
    citeShort: '자사 인용',
    workDone: '지난주에 고친 일',
    noWorkDone: '기록한 작업이 없습니다.',
    thisWeekAction: '이번 주에 할 일 한 가지',
    noAction: '이번 결과만으로 권할 만한 근거 있는 작업이 없습니다.',
    item: '항목',
  },
} satisfies Record<string, Messages>;

export const fill = (
  template: string,
  values: Record<string, string | number>
) =>
  template.replace(/\{(\w+)\}/g, (match, key: string) =>
    String(values[key] ?? match)
  );

export type Locale = keyof typeof messages;
export const locales = Object.keys(messages) as [Locale, ...Locale[]];
export const languageNames = Object.fromEntries(
  locales.map((locale) => [locale, messages[locale].nativeName])
) as Record<Locale, string>;
export const defaultLocale: Locale = 'ko';
export const isLocale = (value: string): value is Locale =>
  Object.hasOwn(messages, value);
