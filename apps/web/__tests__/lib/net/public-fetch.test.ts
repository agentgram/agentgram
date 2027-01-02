import { createServer, type RequestListener, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { gzipSync } from 'node:zlib';
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { scanUrl } from '@/lib/ax-score/scanner';
import {
  assertPublicUrl,
  NonPublicUrlError,
  publicFetch,
} from '@/lib/net/public-fetch';

const dns = vi.hoisted(() => ({
  hosts: new Map<string, string[]>(),
  lookups: [] as string[],
}));

// 127.0.0.1 plays the public internet and ::1 the private network, so the
// tests use real sockets without leaving this machine.
vi.mock('@/lib/net/public-address', () => ({
  isPublicAddress: (address: string) => address === '127.0.0.1',
}));

vi.mock('node:dns', async (importOriginal) => {
  const original = await importOriginal<typeof import('node:dns')>();
  const lookup = (
    hostname: string,
    _options: unknown,
    callback: (error: Error | null, addresses?: unknown) => void
  ) => {
    dns.lookups.push(hostname);
    const addresses = dns.hosts.get(hostname);
    if (!addresses) return callback(new Error('ENOTFOUND'));
    callback(
      null,
      addresses.map((address) => ({
        address,
        family: address.includes(':') ? 6 : 4,
      }))
    );
  };
  return { ...original, default: { ...original, lookup }, lookup };
});

const options = { timeoutMs: 2_000, maxBytes: 1_000 };
let publicServer: Server;
let privateServer: Server;
let publicPort: number;
let privatePort: number;
let privateHits = 0;
let respond: RequestListener;

const listen = (server: Server, host: string) =>
  new Promise<number>((resolve) =>
    server.listen(0, host, () =>
      resolve((server.address() as AddressInfo).port)
    )
  );

beforeAll(async () => {
  publicServer = createServer((req, res) => respond(req, res));
  privateServer = createServer((_req, res) => {
    privateHits += 1;
    res.end('private');
  });
  publicPort = await listen(publicServer, '127.0.0.1');
  privatePort = await listen(privateServer, '::1');
});

afterAll(() => {
  publicServer.close();
  privateServer.close();
});

beforeEach(() => {
  privateHits = 0;
  dns.lookups.length = 0;
  dns.hosts.clear();
  dns.hosts.set('site.test', ['127.0.0.1']);
  dns.hosts.set('private.test', ['::1']);
  dns.hosts.set('mixed.test', ['127.0.0.1', '::1']);
  respond = (_req, res) => res.end('hello');
});

describe('publicFetch', () => {
  it('reads a public site by name', async () => {
    const result = await publicFetch(
      `http://site.test:${publicPort}/`,
      options
    );
    expect(result).toMatchObject({ status: 200, body: 'hello' });
  });

  it('connects to the checked address without resolving again', async () => {
    await publicFetch(`http://site.test:${publicPort}/`, options);
    expect(dns.lookups).toEqual(['site.test']);
  });

  it.each(['private.test', 'mixed.test', '[::1]'])(
    'refuses %s before connecting',
    async (host) => {
      await expect(
        publicFetch(`http://${host}:${privatePort}/`, options)
      ).rejects.toBeInstanceOf(NonPublicUrlError);
      expect(privateHits).toBe(0);
    }
  );

  it.each(['[::1]', 'private.test'])(
    'refuses a redirect to %s',
    async (host) => {
      respond = (_req, res) =>
        res
          .writeHead(302, { location: `http://${host}:${privatePort}/` })
          .end();
      await expect(
        publicFetch(`http://site.test:${publicPort}/`, options)
      ).rejects.toBeInstanceOf(NonPublicUrlError);
      expect(privateHits).toBe(0);
    }
  );

  it('checks a name again when a redirect returns to it', async () => {
    respond = (_req, res) => {
      dns.hosts.set('site.test', ['::1']);
      res.writeHead(302, { location: '/next' }).end();
    };
    await expect(
      publicFetch(`http://site.test:${publicPort}/`, options)
    ).rejects.toBeInstanceOf(NonPublicUrlError);
  });

  it('refuses redirects to other protocols', async () => {
    respond = (_req, res) =>
      res.writeHead(302, { location: 'file:///etc/hosts' }).end();
    await expect(
      publicFetch(`http://site.test:${publicPort}/`, options)
    ).rejects.toBeInstanceOf(NonPublicUrlError);
  });

  it('follows public redirects and stops a loop', async () => {
    respond = (req, res) =>
      req.url === '/done'
        ? res.end('done')
        : res.writeHead(302, { location: '/done' }).end();
    const followed = await publicFetch(
      `http://site.test:${publicPort}/`,
      options
    );
    expect(followed.body).toBe('done');

    respond = (_req, res) => res.writeHead(302, { location: '/' }).end();
    await expect(
      publicFetch(`http://site.test:${publicPort}/`, options)
    ).rejects.toThrow('Too many redirects');
  });

  it('decodes compressed pages and limits their size', async () => {
    respond = (_req, res) =>
      res
        .writeHead(200, { 'content-encoding': 'gzip' })
        .end(gzipSync('a'.repeat(50_000)));
    const result = await publicFetch(
      `http://site.test:${publicPort}/`,
      options
    );
    expect(result.body).toBe('a'.repeat(1_000));
  });

  it('stops a site that never answers', async () => {
    respond = () => undefined;
    await expect(
      publicFetch(`http://site.test:${publicPort}/`, {
        ...options,
        timeoutMs: 100,
      })
    ).rejects.toThrow();
  });
});

describe('assertPublicUrl', () => {
  it('rejects private, unknown and non-web addresses', async () => {
    for (const url of [
      'http://private.test/',
      'http://unknown.test/',
      'ftp://site.test/',
    ]) {
      await expect(assertPublicUrl(new URL(url))).rejects.toThrow();
    }
    await expect(
      assertPublicUrl(new URL('http://site.test/'))
    ).resolves.toBeUndefined();
  });
});

describe('scanUrl', () => {
  it('scans a public site without using the global fetch', async () => {
    const globalFetch = vi.spyOn(globalThis, 'fetch');
    respond = (req, res) =>
      req.url === '/llms.txt'
        ? res.end('# Site\n> Summary\n- [Docs](https://site.test/docs)')
        : res.end('<title>Site</title>');
    const { signals } = await scanUrl(`http://site.test:${publicPort}`);
    expect(signals.llmsTxt.found).toBe(true);
    expect(globalFetch).not.toHaveBeenCalled();
    globalFetch.mockRestore();
  });

  it('fails the scan when one page redirects to a private address', async () => {
    respond = (req, res) =>
      req.url === '/robots.txt'
        ? res.writeHead(302, { location: `http://[::1]:${privatePort}/` }).end()
        : res.end('ok');
    await expect(
      scanUrl(`http://site.test:${publicPort}`)
    ).rejects.toBeInstanceOf(NonPublicUrlError);
    expect(privateHits).toBe(0);
  });
});
