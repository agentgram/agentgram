import { lookup, type LookupAddress } from 'node:dns';
import { request as httpRequest, type IncomingMessage } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { isIP, type LookupFunction } from 'node:net';
import type { Readable } from 'node:stream';
import { createBrotliDecompress, createGunzip, createInflate } from 'node:zlib';
import { isPublicAddress } from './public-address';

const MAX_REDIRECTS = 5;
const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

export class NonPublicUrlError extends Error {
  constructor() {
    super('The URL does not point to a public website');
    this.name = 'NonPublicUrlError';
  }
}

type PublicFetchOptions = {
  method?: 'GET' | 'HEAD';
  headers?: Record<string, string>;
  timeoutMs: number;
  maxBytes: number;
};

type PublicFetchResult = {
  status: number;
  headers: Record<string, string>;
  body: string;
};

function resolveAll(hostname: string): Promise<LookupAddress[]> {
  return new Promise((resolve, reject) => {
    lookup(hostname, { all: true }, (error, addresses) =>
      error ? reject(error) : resolve(addresses)
    );
  });
}

/**
 * Resolves the URL's host and returns its addresses, or throws when any of them
 * is not public. Callers must connect to the returned addresses only.
 */
async function resolvePublicAddresses(url: URL): Promise<LookupAddress[]> {
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new NonPublicUrlError();
  }

  const hostname = url.hostname.replace(/^\[|\]$/g, '');
  const family = isIP(hostname);
  const addresses = family
    ? [{ address: hostname, family }]
    : await resolveAll(hostname);

  if (
    addresses.length === 0 ||
    !addresses.every(({ address }) => isPublicAddress(address))
  ) {
    throw new NonPublicUrlError();
  }
  return addresses;
}

/** Throws when the URL cannot be resolved or is not on the public internet. */
export async function assertPublicUrl(url: URL): Promise<void> {
  await resolvePublicAddresses(url);
}

function decoded(response: IncomingMessage): Readable {
  const decoder = {
    gzip: createGunzip,
    'x-gzip': createGunzip,
    deflate: createInflate,
    br: createBrotliDecompress,
  }[response.headers['content-encoding']?.trim().toLowerCase() ?? ''];
  if (!decoder) return response;

  const output = decoder();
  response.on('error', (error) => output.destroy(error));
  return response.pipe(output);
}

async function readBody(
  response: IncomingMessage,
  maxBytes: number
): Promise<string> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of decoded(response)) {
    const bytes = chunk as Buffer;
    chunks.push(bytes.subarray(0, maxBytes - size));
    size += bytes.length;
    if (size >= maxBytes) break;
  }
  return Buffer.concat(chunks).toString('utf8');
}

function send(
  url: URL,
  addresses: LookupAddress[],
  { method = 'GET', headers }: PublicFetchOptions,
  signal: AbortSignal
): Promise<IncomingMessage> {
  // Connect to the addresses that were checked instead of resolving again.
  const pinnedLookup: LookupFunction = (_hostname, options, callback) => {
    if (options.all) callback(null, addresses);
    else callback(null, addresses[0].address, addresses[0].family);
  };

  return new Promise((resolve, reject) => {
    const request = url.protocol === 'https:' ? httpsRequest : httpRequest;
    request(
      url,
      {
        method,
        headers: { ...headers, 'Accept-Encoding': 'gzip, deflate, br' },
        agent: false,
        lookup: pinnedLookup,
        signal,
      },
      resolve
    )
      .on('error', reject)
      .end();
  });
}

/**
 * Fetches a user-supplied URL from the server. Every hop, including redirects,
 * is resolved and checked, and the connection uses the checked addresses.
 */
export async function publicFetch(
  input: string | URL,
  options: PublicFetchOptions
): Promise<PublicFetchResult> {
  const signal = AbortSignal.timeout(options.timeoutMs);
  const timedOut = new Promise<never>((_resolve, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason), {
      once: true,
    });
  });

  const run = async (): Promise<PublicFetchResult> => {
    let url = new URL(input);
    for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
      const addresses = await resolvePublicAddresses(url);
      const response = await send(url, addresses, options, signal);
      const status = response.statusCode ?? 0;
      const location = response.headers.location;

      if (REDIRECT_STATUSES.has(status) && location) {
        response.destroy();
        url = new URL(location, url);
        continue;
      }

      const headers = Object.fromEntries(
        Object.entries(response.headers).map(([key, value]) => [
          key,
          Array.isArray(value) ? value.join(', ') : (value ?? ''),
        ])
      );
      const readable =
        options.method !== 'HEAD' && status >= 200 && status < 300;
      const body = readable ? await readBody(response, options.maxBytes) : '';
      response.destroy();
      return { status, headers, body };
    }
    throw new Error('Too many redirects');
  };

  return Promise.race([run(), timedOut]);
}
