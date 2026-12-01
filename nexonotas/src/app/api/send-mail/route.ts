import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import { isValidEmail, MAX_MAIL_ATTACH_BYTES } from '@/lib/validations';

export async function POST(request: Request) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Sesión caducada. Vuelve a iniciar sesión. El borrador se conserva.' }, { status: 401 });
  }

  let payload: {
    clientId?: string; recipient?: string; subject?: string; body?: string;
    noteIds?: string[]; imageIds?: string[];
  };
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: 'Petición no válida.' }, { status: 400 });
  }

  const clientId = String(payload.clientId ?? '');
  const recipient = String(payload.recipient ?? '').trim();
  const subject = String(payload.subject ?? '').trim();
  const body = String(payload.body ?? '');
  const noteIds = Array.isArray(payload.noteIds) ? payload.noteIds.map(String) : [];
  const imageIds = Array.isArray(payload.imageIds) ? payload.imageIds.map(String) : [];

  if (!clientId || noteIds.length === 0) {
    return NextResponse.json({ error: 'Selecciona al menos una nota.' }, { status: 400 });
  }
  if (!isValidEmail(recipient)) {
    return NextResponse.json({ error: 'El destinatario no es un correo válido.' }, { status: 400 });
  }
  if (!subject || body.trim().length === 0) {
    return NextResponse.json({ error: 'El correo necesita asunto y contenido.' }, { status: 400 });
  }

  // Verificación de propiedad: el cliente pertenece al usuario
  const { data: client } = await supabase
    .from('clients').select('id, name, owner_id').eq('id', clientId).single();
  if (!client || client.owner_id !== user.id) {
    return NextResponse.json({ error: 'Cliente no encontrado.' }, { status: 404 });
  }

  // Todas las notas deben existir, ser del usuario y del mismo cliente
  const { data: notes } = await supabase
    .from('notes')
    .select('id, client_id, notes_of_client:clients!inner(owner_id)')
    .in('id', noteIds);
  if (!notes || notes.length !== noteIds.length) {
    return NextResponse.json({ error: 'Alguna nota seleccionada no existe.' }, { status: 400 });
  }
  for (const n of notes) {
    const c = Array.isArray(n.notes_of_client) ? n.notes_of_client[0] : n.notes_of_client;
    if (n.client_id !== clientId || c?.owner_id !== user.id) {
      return NextResponse.json({ error: 'Las notas deben pertenecer a este cliente.' }, { status: 403 });
    }
  }

  // Prevención de envíos duplicados: mismo contenido aceptado en los últimos 15 minutos
  const { data: duplicate } = await supabase
    .from('mailings')
    .select('id')
    .eq('owner_id', user.id)
    .eq('recipient', recipient)
    .eq('subject', subject)
    .eq('sent_content', body)
    .in('status', ['processing', 'accepted', 'delivered'])
    .gte('requested_at', new Date(Date.now() - 15 * 60 * 1000).toISOString())
    .limit(1);
  if (duplicate && duplicate.length > 0) {
    return NextResponse.json(
      { error: 'Este correo ya se está procesando o se envió hace unos minutos. Revisa el historial antes de reenviar.' },
      { status: 409 }
    );
  }

  // Registrar el envío en estado "processing"
  const { data: mailing, error: insertErr } = await supabase
    .from('mailings')
    .insert({
      owner_id: user.id,
      client_id: clientId,
      recipient,
      subject,
      sent_content: body,
      status: 'processing',
    })
    .select('id')
    .single();
  if (insertErr || !mailing) {
    return NextResponse.json({ error: 'No se ha podido registrar el envío. Inténtalo de nuevo.' }, { status: 500 });
  }

  const markFailed = async (msg: string, statusMessage?: string) => {
    await supabase
      .from('mailings')
      .update({ status: 'failed', status_message: statusMessage ?? null })
      .eq('id', mailing.id);
    return NextResponse.json({ error: msg }, { status: 502 });
  };

  if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM_EMAIL) {
    return markFailed(
      'Envío pendiente de configuración: faltan RESEND_API_KEY o RESEND_FROM_EMAIL en el servidor.',
      'not_configured'
    );
  }

  // Adjuntos: verificar propiedad y tamaño total
  const attachments: { filename: string; content: string }[] = [];
  if (imageIds.length > 0) {
    const { data: images } = await supabase
      .from('images')
      .select('id, storage_path, mime_type, size_bytes, note_id, image_note:notes!inner(client_id)')
      .in('id', imageIds);
    if (!images || images.length !== imageIds.length) {
      return markFailed('Alguna fotografía adjunta no existe.');
    }
    let total = 0;
    for (const img of images) {
      const n = Array.isArray(img.image_note) ? img.image_note[0] : img.image_note;
      if (n?.client_id !== clientId) return markFailed('Los adjuntos deben pertenecer a este cliente.');
      total += img.size_bytes ?? 0;
    }
    if (total > MAX_MAIL_ATTACH_BYTES) {
      return markFailed('Los adjuntos superan los 15 MB en total.');
    }
    for (const [idx, img] of images.entries()) {
      const { data: fileData, error: dlErr } = await supabase.storage
        .from('note-images').download(img.storage_path);
      if (dlErr || !fileData) return markFailed('No se ha podido leer una fotografía adjunta.');
      const buf = Buffer.from(await fileData.arrayBuffer());
      const ext = img.mime_type === 'image/png' ? 'png' : img.mime_type === 'image/webp' ? 'webp' : 'jpg';
      attachments.push({ filename: `fotografia-${idx + 1}.${ext}`, content: buf.toString('base64') });
    }
  }

  const { data: profile } = await supabase
    .from('profiles').select('reply_to_email').eq('id', user.id).single();

  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const { data, error } = await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL,
      to: recipient,
      reply_to: profile?.reply_to_email || undefined,
      subject,
      text: body,
      attachments: attachments.length > 0 ? attachments : undefined,
    });

    if (error || !data) {
      return markFailed('No se ha podido enviar. El borrador se conserva.', error?.message);
    }

    await supabase
      .from('mailings')
      .update({ status: 'accepted', provider_id: data.id })
      .eq('id', mailing.id);

    await supabase.from('mailing_items').insert(
      notes.flatMap((n) =>
        imageIds.length > 0 && attachments.length > 0
          ? imageIds.map((imageId) => ({ mailing_id: mailing.id, note_id: n.id, image_id: imageId }))
          : [{ mailing_id: mailing.id, note_id: n.id, image_id: null }]
      )
    );

    return NextResponse.json({
      message: 'El proveedor ha aceptado el correo para su envío. Esto no garantiza que ya haya sido entregado.',
      mailingId: mailing.id,
    });
  } catch (err) {
    return markFailed('No se ha podido enviar. El borrador se conserva.', err instanceof Error ? err.message : undefined);
  }
}
