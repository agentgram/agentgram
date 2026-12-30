import { z } from 'zod';
import { noStore, visibilityStore } from '@/lib/visibility/storage';

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) {
    return Response.json(
      { state: 'invalid' },
      { status: 400, headers: noStore }
    );
  }
  const send = (data: object, status = 200) =>
    Response.json(data, { status, headers: noStore });
  try {
    const db = visibilityStore();
    const { data: job, error } = await db
      .from('visibility_jobs')
      .select('state,created_at,result,input')
      .eq('id', id)
      .maybeSingle();
    if (error) return send({ state: 'unavailable' }, 503);
    if (!job) return send({ state: 'invalid' }, 404);
    if (job.state === 'done' && job.result) {
      return send({
        state: 'done',
        result: { ...job.result, input: job.input },
      });
    }
    if (job.state === 'failed' || job.state === 'daily_limit')
      return send({ state: job.state });

    const maxAge = job.state === 'queued' ? 90_000 : 360_000;
    const { data: heartbeat } = await db
      .from('visibility_heartbeat')
      .select('seen_at')
      .maybeSingle();
    if (
      !heartbeat ||
      Date.now() - Date.parse(heartbeat.seen_at) >= 65_000 ||
      Date.now() - Date.parse(job.created_at) >= maxAge
    ) {
      return send({ state: 'unavailable' }, 503);
    }
    return send({ state: job.state });
  } catch {
    return send({ state: 'unavailable' }, 503);
  }
}
