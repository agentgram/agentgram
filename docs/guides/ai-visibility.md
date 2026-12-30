# AI visibility diagnostics

The localized landing and inquiry pages are at /ko and /en. Visitors select an answer language and a country independently, review two buyer questions, and confirm the wording before sampling. They can bookmark the result URL. The result is excluded from the sitemap, carries noindex and no-referrer headers, and uses a random ID. Anyone with the URL can read that result. Visitors should enter public brand information and omit personal or confidential details from questions.

The worker uses each confirmed question five times per active model. It stores the question version, market, response timestamp, provider usage, answer, and failure reason for each sample. The report's mention and recommendation denominators include only valid answers. A recommendation uses the model's explicit list. Ranks are shown only when the answer explicitly labels them. Website citations use provider-grounded annotations when available.

The initial release uses Gemini 3.5 Flash-Lite and 3.1 Flash-Lite without live search. URLs proposed by these models are labeled unverified, and the live citation rate is unavailable. Gemini 3 native Google Search grounding charges per internal query and has no documented per-request query cap. The bounded baseline uses neither search nor other billable tools. The OpenAI channel is deployed disabled. Enable it only after confirming a working company key and validating the model's location, source annotations, and usage in preview. [Gemini pricing](https://ai.google.dev/gemini-api/docs/pricing) · [Google Search billing](https://ai.google.dev/gemini-api/docs/google-search) · [OpenAI web search](https://developers.openai.com/api/docs/guides/tools-web-search).

## Service and budgets

Next.js validates requests, uses service-role access for the queue and write-only inquiry intake, and never requests the supplied website. Public database roles cannot read any of the five new tables. The Vercel client IP is bucketed with a server secret. Each bucket can submit three requests per Korean calendar day. Exact matches reuse the same result. The same domain, market and answer language cannot start a second successful diagnostic with different input.

Each sample reserves $0.55 in the database before calling a provider. The reservation covers Gemini Flash-Lite's full documented input and output limits at list price, rounded up. With provider usage present, the worker records the undiscounted token cost and releases the rest. Unknown charges keep the reservation. All sample admissions are serialized and the sum may not cross $3 per Korean calendar day. At 23:50 KST the queue closes to new work. No sample can be reserved in the last minute of the day. A claimed sample is never automatically retried. Expired claims are surfaced as unavailable.

The worker runs one environment at a time. Keep provider credentials on the worker host. The web host needs its existing Supabase credentials. Never attach both the staging and production workers to the same provider budget concurrently.

## Verification and rollback

1. Apply the additive migration to preview. Run `supabase/tests/visibility.sql` against an isolated database with the migration applied. It checks offline admission, duplicate reuse, IP limits, spend controls and anonymous denial.
2. Start the worker with preview credentials. Check its heartbeat and submit the two localized diagnostic forms and an inquiry. Verify the record as an operator and verify the result URL's noindex header.
3. Apply the same migration to production and switch the worker to production credentials. Release the tested commit through the repository's normal release PR. Recheck both languages, `/explore`, `/api/v1/posts`, `/api/v1/health`, and `/ax-score`.
4. To roll back, stop the diagnostics worker and restore the previous Vercel deployment. Preserve the queue, sample and inquiry tables. Existing governance checkout remains accessible at `/governance-plans` on the new deployment.

Use privileged access to retrieve inquiries. Store contact data only for inquiry follow-up. The receipt API never returns contact fields.
