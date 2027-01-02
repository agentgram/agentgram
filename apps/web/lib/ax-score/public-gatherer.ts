import { HttpGatherer } from '@agentgram/ax-score';
import type {
  AXConfig,
  FileProbe,
  HttpGatherResult,
} from '@agentgram/ax-score';
import { NonPublicUrlError, publicFetch } from '@/lib/net/public-fetch';

const MAX_BODY_BYTES = 512_000;
const DEFAULT_TIMEOUT_MS = 30_000;
const REQUEST_HEADERS = { 'User-Agent': 'AX-Score/1.0 (agent-audit)' };

async function probe(
  baseUrl: string,
  path: string,
  timeoutMs: number
): Promise<FileProbe> {
  try {
    const { status, body } = await publicFetch(new URL(path, baseUrl), {
      headers: REQUEST_HEADERS,
      timeoutMs,
      maxBytes: MAX_BODY_BYTES,
    });
    const found = status >= 200 && status < 300;
    return { found, content: found ? body : null, statusCode: status };
  } catch (error) {
    if (error instanceof NonPublicUrlError) throw error;
    return { found: false, content: null, statusCode: null };
  }
}

async function readHeaders(
  url: string,
  timeoutMs: number
): Promise<Record<string, string>> {
  try {
    const { headers } = await publicFetch(url, {
      method: 'HEAD',
      headers: REQUEST_HEADERS,
      timeoutMs,
      maxBytes: 0,
    });
    return headers;
  } catch (error) {
    if (error instanceof NonPublicUrlError) throw error;
    return {};
  }
}

async function gatherPublicSite(config: AXConfig): Promise<HttpGatherResult> {
  const { url, timeout = DEFAULT_TIMEOUT_MS } = config;
  const [
    main,
    robotsTxt,
    llmsTxt,
    openapiSpec,
    aiPlugin,
    sitemapXml,
    securityTxt,
    headers,
  ] = await Promise.all([
    probe(url, '/', timeout),
    probe(url, '/robots.txt', timeout),
    probe(url, '/llms.txt', timeout),
    probe(url, '/openapi.json', timeout),
    probe(url, '/.well-known/ai-plugin.json', timeout),
    probe(url, '/sitemap.xml', timeout),
    probe(url, '/.well-known/security.txt', timeout),
    readHeaders(url, timeout),
  ]);

  return {
    url,
    statusCode: main.statusCode ?? 0,
    headers,
    body: main.content ?? '',
    robotsTxt,
    llmsTxt,
    openapiSpec,
    aiPlugin,
    sitemapXml,
    securityTxt,
  };
}

/**
 * runAudit() creates its own HttpGatherer and has no option for the HTTP client,
 * so the class is pointed at publicFetch before any audit runs.
 */
export function installPublicGatherer(): void {
  HttpGatherer.prototype.gather = gatherPublicSite;
}
