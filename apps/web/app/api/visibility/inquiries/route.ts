import { randomUUID } from 'node:crypto';
import { inquiryInput } from '@/lib/visibility/input';
import { noStore, readForm, visibilityStore } from '@/lib/visibility/storage';

export async function POST(request: Request) {
  const input = inquiryInput.safeParse(await readForm(request));
  const send = (data: object, status: number) =>
    Response.json(data, { status, headers: noStore });
  if (!input.success) return send({ state: 'invalid' }, 400);
  const data = input.data;
  try {
    const db = visibilityStore();
    const { data: inserted, error } = await db
      .from('visibility_inquiries')
      .upsert(
        {
          id: randomUUID(),
          request_id: data.requestId,
          brand: data.brand,
          name: data.name,
          email: data.email,
          site: data.site || null,
          phone: data.phone || null,
          message: data.message || null,
          language: data.language,
          consent_version: '2026-12-30',
        },
        { onConflict: 'request_id', ignoreDuplicates: true }
      )
      .select('id')
      .maybeSingle();
    if (error) return send({ state: 'unavailable' }, 503);
    if (inserted) return send({ state: 'sent', id: inserted.id }, 201);
    const { data: existing } = await db
      .from('visibility_inquiries')
      .select('id')
      .eq('request_id', data.requestId)
      .maybeSingle();
    if (existing) return send({ state: 'sent', id: existing.id }, 200);
  } catch {
    // The response carries only a status and receipt identifier.
  }
  return send({ state: 'unavailable' }, 503);
}
