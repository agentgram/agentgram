# AI visibility diagnostics

The localized landing and inquiry pages are at /ko and /en. Visitors select an answer language and a country independently, review two buyer questions, and confirm the wording before sampling. They can bookmark the result URL. The result is excluded from the sitemap, carries noindex and no-referrer headers, and uses a random ID. Anyone with the URL can read that result. Visitors should enter public brand information and omit personal or confidential details from questions.

The worker uses each confirmed question five times per active model. It stores the question version, market, response timestamp, provider usage, answer, and failure reason for each sample. The report's mention and recommendation denominators include only valid answers. A recommendation uses the model's explicit list. Ranks are shown only when the answer explicitly labels them. Website citations use provider-grounded annotations when available.

## Provider scope

Gemini 3.5 Flash-Lite and 3.1 Flash-Lite measure what the model already knows without a search tool. In-call probe results for native Grounding were not stored. Google requires showing grounded results and suggestions together to the requesting user and restricts analyzing and collecting them separately. API response metadata may omit chargeable search queries and Gemini's monthly spend cap has a processing delay. Keep native Grounding off. [Gemini terms](https://ai.google.dev/gemini-api/terms#grounding-with-google-search) · [Billed queries](https://ai.google.dev/gemini-api/docs/google-search#counting-billed-search-queries) · [Billing caps](https://ai.google.dev/gemini-api/docs/billing#spend-caps).

The optional live channel uses OpenAI Responses with a single hosted web-search tool call. The Services Agreement sections 2.2 and 4.1 permit integrating the API for end users and assign Output rights as between OpenAI and the customer. Third-party rights and other terms still apply. Public documents reviewed do not specify a web-search-output retention period or a separate permission for every type of analytics. Store only the observations needed for reports, avoid collecting destination-page content, and preserve prominent clickable inline citations wherever answers are displayed. Use `store: false` for the provider request. [Services Agreement](https://openai.com/policies/services-agreement/) · [Service Terms](https://openai.com/policies/service-terms/) · [Web Search documentation](https://developers.openai.com/api/docs/guides/tools-web-search) · [API data controls](https://developers.openai.com/api/docs/guides/your-data).

| Candidate | API and use restrictions |
| --- | --- |
| Claude | Commercial terms assign output rights subject to provider terms and applicable law. Web search takes `max_uses` and meters `usage.server_tool_use.web_search_requests`. Display original source citations with direct output. For reprocessed output, the docs direct customers to consult their legal team on citation treatment. A retention or aggregation rule specific to this use was not confirmed. [Commercial terms](https://www.anthropic.com/legal/commercial-terms) · [Search and citations](https://platform.claude.com/docs/en/agents-and-tools/tool-use/web-search-tool) |
| Perplexity | API Terms 2.1 and 2.3 cover on-app display and output ownership, subject to AUP and any third-party model terms. The Agent API offers cited answers and reported estimated cost. The separate Search API offers ranked links. The reviewed material does not establish a general retention or aggregation permission for third-party search results or a universal link-display rule. [API Terms](https://www.perplexity.ai/en-GB/hub/legal/perplexity-api-terms-of-service) · [Agent API](https://docs.perplexity.ai/docs/agent-api/migrate-from-sonar/overview) · [Pricing](https://docs.perplexity.ai/docs/getting-started/pricing) |

## Next step

The report suggests one step at most. `apps/web/lib/visibility/next-step.ts` picks it from the measured gap and links the published source behind it: crawler access from official search documentation, figures and sources from the GEO paper, and citation checks from research on verifiability. When the result matches none of these, the suggestion is left out. Do not add a method that only a vendor claims.

## Weekly reports

An operator registers a brand and up to five questions per market, then runs the measurement by hand. The customer opens `/ko/reports/<token>` or `/en/reports/<token>`.

- **Access.** The token holds 256 random bits and the database stores only its SHA-256 hash. The operator sees the link once and can replace it, which disables the old one. The page is rendered on the server from rows that belong to that customer, and it returns 404 for an unknown or closed link. It carries `noindex`, `no-store` and `no-referrer`. The public diagnostics endpoint does not return weekly measurements.
- **Setup versions.** A panel fixes the market, language, questions, aliases and competitors. An edit creates a new version and a new baseline.
- **Comparison.** A change in percentage points appears only when both weeks used the same panel version, measurement version, questions and models. Otherwise the change is blank and the page says why. Last week means exactly one week earlier. Model knowledge and live search are never added together.
- **Budget.** Each question is one job in the existing queue. Weekly samples use the same reservation and the same USD 3 daily limit. Free diagnostics go first. When the limit stops a run, the operator repeats the command the next day of the same week and only the missing questions are measured.
- **Sample data.** A customer row marked `is_sample` shows a notice on every page and cannot be measured.

The worker also sends one notice per inquiry to the operators. The notice holds the receipt number and time only. A failed notice stays pending and is retried.

## Service and budgets

Next.js validates requests, uses service-role access for the queue and write-only inquiry intake, and never requests the supplied website. Public database roles cannot read any visibility table. The Vercel client IP is bucketed with a server secret. Each bucket can submit three requests per Korean calendar day. Exact matches reuse the same result. The same domain, market and answer language reuse one diagnostic per measurement version and channel profile.

Each sample reserves $0.55 in the database before calling a provider. The reservation covers the two non-search Gemini models and the pinned OpenAI GPT-6 Luna Standard profile at list price. The OpenAI bound includes a single search, two possible full 1,050,000-token contexts at the higher in-memory cache-write input rate of $0.25 per million, and up to 900 output tokens at the long-context rate. Settle using the provider's `tool_usage.web_search.num_requests`, rather than inferring billing from response output items. If the count is unavailable or outside the configured cap, hold the reservation and exclude the answer from measured search results. Pricing or capability changes require a new bound before the model is enabled. [GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna) · [Pricing](https://developers.openai.com/api/docs/pricing) · [Response usage](https://developers.openai.com/api/reference/python/resources/responses/methods/retrieve) With provider usage present, the worker records the undiscounted token cost and releases the rest. Unknown charges keep the reservation. All sample admissions are serialized and the sum may not cross $3 per Korean calendar day. At 23:50 KST the queue closes to new work. No sample can be reserved in the last minute of the day. A claimed sample is never automatically retried. Expired claims are surfaced as unavailable.

The worker runs one environment at a time. Keep provider credentials on the worker host. The web host needs its existing Supabase credentials. The worker keeps the OpenAI live channel ready for a valid provider key at restart. With search active, the two channels keep separate denominators and reports. Never attach both the staging and production workers to the same provider budget concurrently.

## Verification and rollback

1. Apply the additive migration to preview. Run `supabase/tests/visibility.sql` and `supabase/tests/visibility_weekly.sql` against an isolated database with the migration applied. It checks offline admission, duplicate reuse, IP limits, spend controls and anonymous denial.
2. Start the worker with preview credentials. Check its heartbeat and submit the two localized diagnostic forms and an inquiry. Verify the record as an operator and verify the result URL's noindex header.
3. Apply the same migration to production and switch the worker to production credentials. Release the tested commit through the repository's normal release PR. Recheck both languages, `/explore`, `/api/v1/posts`, `/api/v1/health`, and `/ax-score`.
4. To roll back, stop the diagnostics worker and restore the previous Vercel deployment. Preserve the visibility tables. The weekly migration only adds tables, a nullable column and a queue order, so the previous web and worker versions keep running on it. Existing governance checkout remains accessible at `/governance-plans` on the new deployment.

Use privileged access to retrieve inquiries. Store contact data only for inquiry follow-up. The receipt API never returns contact fields.
