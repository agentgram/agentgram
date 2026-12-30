import { z } from 'zod';
import {
  countNamedBrands,
  type NamedAnswer,
} from '@/lib/visibility/brand-aggregation';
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
      .select('state,created_at,result,input,recount')
      .eq('id', id)
      // Weekly measurements belong to one customer and open only through their report link.
      .not('measurement_version', 'like', 'weekly-%')
      .maybeSingle();
    if (error) return send({ state: 'unavailable' }, 503);
    if (!job) return send({ state: 'invalid' }, 404);
    const result = job.recount ?? job.result;
    const input = job.recount?.input ?? job.input;
    if (job.state === 'done' && result) {
      const { data: rows, error: samplesError } = await db
        .from('visibility_samples')
        .select(
          'text:observation->>answer,names:observation->recommendations,citations:observation->citations,grounded:observation->grounded'
        )
        .eq('job_id', id)
        .filter('observation->>state', 'eq', 'ok')
        .order('slot')
        .overrideTypes<
          (NamedAnswer & { grounded: boolean })[],
          { merge: false }
        >();
      if (samplesError) return send({ state: 'unavailable' }, 503);
      const count = (observations: typeof rows) =>
        countNamedBrands(observations ?? [], input.brand, input.language, {
          ...input,
          questions: result?.questions,
        });
      const channels = result.channels?.map((channel) => ({
        ...channel,
        brands: count(
          rows?.filter((row) => row.grounded === (channel.channel === 'web')) ??
            []
        ),
      }));
      return send({
        state: 'done',
        result: {
          ...result,
          brands: count(rows),
          channels,
          input,
        },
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
