import { createHash, createHmac } from 'node:crypto';
import { isIP, SocketAddress } from 'node:net';
import { confirmedDiagnostic } from '@/lib/visibility/input';
import { noStore, readForm, visibilityStore } from '@/lib/visibility/storage';

export async function POST(request: Request) {
  const input = confirmedDiagnostic.safeParse(await readForm(request));
  if (!input.success)
    return Response.json(
      { state: 'invalid' },
      { status: 400, headers: noStore }
    );

  const ip =
    request.headers.get('x-vercel-forwarded-for')?.trim() ??
    (process.env.VERCEL ? '' : '127.0.0.1');
  const family = isIP(ip);
  const salt = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!family || !salt)
    return Response.json(
      { state: 'unavailable' },
      { status: 503, headers: noStore }
    );
  const address = new SocketAddress({
    address: ip,
    family: family === 4 ? 'ipv4' : 'ipv6',
  }).address;
  const bucket = createHmac('sha256', salt)
    .update('visibility-ip:' + address)
    .digest('hex');
  const jobInput = { ...input.data, measurementVersion: 'buyer-v2' as const };
  const fingerprint = createHash('sha256')
    .update(JSON.stringify(jobInput))
    .digest('hex');

  try {
    const { data, error } = await visibilityStore().rpc('visibility_enqueue', {
      p_input: jobInput,
      p_bucket: bucket,
      p_fingerprint: fingerprint,
    });
    if (!error && data) {
      const status = {
        accepted: 202,
        rate_limited: 429,
        daily_limit: 429,
        already_measured: 409,
        unavailable: 503,
      }[data.state];
      return Response.json(data, { status, headers: noStore });
    }
  } catch {
    // Service errors are reported without exposing credentials or request contents.
  }
  return Response.json(
    { state: 'unavailable' },
    { status: 503, headers: noStore }
  );
}
