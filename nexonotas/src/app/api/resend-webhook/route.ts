import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { Webhook } from 'svix';

// Actualiza mailings a "delivered"/"bounced" ÚNICAMENTE con confirmación real de Resend.
// En Resend: Webhooks -> añadir endpoint https://TU-DOMINIO/api/resend-webhook y copiar el Signing secret.
export async function POST(request: Request) {
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: 'Webhook no configurado.' }, { status: 500 });
  }

  const payload = await request.text();
  const svixId = request.headers.get('svix-id');
  const svixTimestamp = request.headers.get('svix-timestamp');
  const svixSignature = request.headers.get('svix-signature');

  let evt: { type: string; data: { email_id?: string } };
  try {
    const wh = new Webhook(secret);
    evt = wh.verify(payload, {
      'svix-id': svixId ?? '',
      'svix-timestamp': svixTimestamp ?? '',
      'svix-signature': svixSignature ?? '',
    }) as typeof evt;
  } catch {
    return NextResponse.json({ error: 'Firma inválida.' }, { status: 400 });
  }

  const providerId = evt.data?.email_id;
  if (!providerId) return NextResponse.json({ ok: true });

  const supabase = createClient();
  const newStatus =
    evt.type === 'email.delivered' ? 'delivered'
    : evt.type === 'email.bounced' || evt.type === 'email.failed' ? 'bounced'
    : null;

  if (newStatus) {
    await supabase
      .from('mailings')
      .update({ status: newStatus })
      .eq('provider_id', providerId);
  }

  return NextResponse.json({ ok: true });
}
