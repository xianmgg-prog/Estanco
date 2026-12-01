'use client';

import { useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { isValidEmail, MAX_MAIL_ATTACH_BYTES } from '@/lib/validations';
import { Alert, Card } from '@/components/ui';

type NoteItem = {
  id: string; title: string; note_date: string;
  accounting_period: string | null; reviewed_content: string | null;
};

type ImageRow = {
  id: string; note_id: string; storage_path: string; mime_type: string | null; size_bytes: number | null;
};

type SendState =
  | { kind: 'idle' }
  | { kind: 'sending' }
  | { kind: 'sent'; message: string }
  | { kind: 'error'; message: string; notConfigured?: boolean };

export function MailComposer({
  clientId, clientName, clientEmail, notes, replyTo, preselectNoteId,
}: {
  clientId: string;
  clientName: string;
  clientEmail: string;
  notes: NoteItem[];
  replyTo: string;
  preselectNoteId: string | null;
}) {
  const supabase = createClient();
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(preselectNoteId ? [preselectNoteId] : [])
  );
  const [recipient, setRecipient] = useState(clientEmail);
  const [images, setImages] = useState<ImageRow[]>([]);
  const [selectedImages, setSelectedImages] = useState<Set<string>>(new Set());
  const [bodyOverride, setBodyOverride] = useState<string | null>(null);
  const [sendState, setSendState] = useState<SendState>({ kind: 'idle' });

  const selectedNotes = useMemo(
    () => notes.filter((n) => selected.has(n.id)),
    [notes, selected]
  );

  const subject = useMemo(() => {
    const first = selectedNotes[0];
    return first ? `Información sobre ${first.title}` : `Información sobre ${clientName}`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedNotes.length, clientName]);

  const generatedBody = useMemo(() => {
    if (selectedNotes.length === 0) return '';
    const header = `Hola ${clientName}:\n\nTe enviamos la siguiente información:\n`;
    const blocks = selectedNotes.map((n) => {
      const parts = [`— ${n.title} (${n.note_date}${n.accounting_period ? `, periodo ${n.accounting_period}` : ''})`];
      if (n.reviewed_content) parts.push(n.reviewed_content);
      return parts.join('\n');
    });
    return header + '\n' + blocks.join('\n\n') + '\n\nUn saludo.';
  }, [selectedNotes, clientName]);

  const body = bodyOverride ?? generatedBody;

  useEffect(() => {
    async function loadImages() {
      if (selected.size === 0) { setImages([]); return; }
      const { data } = await supabase
        .from('images')
        .select('id, note_id, storage_path, mime_type, size_bytes')
        .in('note_id', Array.from(selected));
      setImages(data ?? []);
    }
    loadImages();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Array.from(selected).join(',')]);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  async function handleSend() {
    setSendState({ kind: 'sending' });
    try {
      const res = await fetch('/api/send-mail', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId,
          recipient: recipient.trim(),
          subject,
          body,
          noteIds: Array.from(selected),
          imageIds: Array.from(selectedImages),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSendState({
          kind: 'error',
          message: data.error ?? 'No se ha podido enviar. El borrador se conserva.',
          notConfigured: data.code === 'not_configured',
        });
        return;
      }
      setSendState({ kind: 'sent', message: data.message ?? 'El proveedor ha aceptado el correo para su envío.' });
    } catch {
      setSendState({ kind: 'error', message: 'No se ha podido enviar. El borrador se conserva. Comprueba tu conexión.' });
    }
  }

  const attachBytes = images
    .filter((i) => selectedImages.has(i.id))
    .reduce((acc, i) => acc + (i.size_bytes ?? 0), 0);

  if (notes.length === 0) {
    return (
      <Card>
        <p className="text-slate-600">
          Este cliente todavía no tiene notas.{' '}
          <a className="text-violet-700 underline" href={`/clients/${clientId}/notes/new`}>Crea la primera</a>.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {sendState.kind === 'sent' && <Alert variant="success">{sendState.message}</Alert>}
      {sendState.kind === 'error' && (
        <Alert variant={sendState.notConfigured ? 'warning' : 'error'}>
          {sendState.message}
          {sendState.notConfigured && (
            <> Configura RESEND_API_KEY y RESEND_FROM_EMAIL en el servidor para activar el envío real.</>
          )}
        </Alert>
      )}

      <Card>
        <fieldset className="space-y-2">
          <legend className="label mb-2">Notas a incluir (del cliente {clientName})</legend>
          {notes.map((n) => (
            <label key={n.id} className="flex items-start gap-3 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
              <input
                type="checkbox"
                checked={selected.has(n.id)}
                onChange={() => toggle(n.id)}
                className="mt-1 h-4 w-4 accent-violet-700"
              />
              <span>
                <span className="font-medium">{n.title}</span>
                <span className="text-sm text-slate-600"> · {n.note_date}</span>
                {n.reviewed_content && (
                  <span className="block text-sm text-slate-600 line-clamp-1">{n.reviewed_content}</span>
                )}
              </span>
            </label>
          ))}
        </fieldset>
      </Card>

      {selected.size > 0 && (
        <Card>
          <div className="space-y-4">
            <div>
              <label htmlFor="recipient" className="label">Destinatario</label>
              <input id="recipient" type="email" value={recipient}
                onChange={(e) => setRecipient(e.target.value)} className="input" />
              {!clientEmail && (
                <p className="text-xs text-warning mt-1">
                  Este cliente no tiene correo guardado. Escríbelo aquí solo para este envío.
                </p>
              )}
            </div>

            <div>
              <label htmlFor="subject" className="label">Asunto</label>
              <input id="subject" type="text" value={subject} readOnly
                className="input bg-slate-50" aria-describedby="subject-help" />
              <p id="subject-help" className="text-xs text-slate-500 mt-1">
                El asunto se genera a partir de la primera nota seleccionada.
              </p>
            </div>

            <div>
              <label htmlFor="body" className="label">Cuerpo del correo</label>
              <textarea id="body" rows={12} value={body}
                onChange={(e) => setBodyOverride(e.target.value)} className="input" />
              <p className="text-xs text-slate-500 mt-1">
                Puedes editar o eliminar cualquier parte antes de enviar. No se añade interpretación contable.
              </p>
            </div>

            {images.length > 0 && (
              <fieldset className="space-y-2">
                <legend className="label mb-2">Fotografías adjuntas (desactivadas por defecto)</legend>
                {images.map((img) => (
                  <label key={img.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedImages.has(img.id)}
                      disabled={!selectedImages.has(img.id) && attachBytes + (img.size_bytes ?? 0) > MAX_MAIL_ATTACH_BYTES}
                      onChange={() => setSelectedImages((prev) => {
                        const next = new Set(prev);
                        if (next.has(img.id)) next.delete(img.id); else next.add(img.id);
                        return next;
                      })}
                      className="h-4 w-4 accent-violet-700"
                    />
                    <span className="text-sm">
                      Fotografía de la nota del {notes.find((n) => n.id === img.note_id)?.note_date ?? ''}
                      {img.size_bytes ? ` · ${(img.size_bytes / 1024 / 1024).toFixed(1)} MB` : ''}
                    </span>
                  </label>
                ))}
                <p className="text-xs text-slate-500">
                  Total adjuntos: {(attachBytes / 1024 / 1024).toFixed(1)} MB (máx. 15 MB)
                </p>
              </fieldset>
            )}

            {replyTo && (
              <p className="text-xs text-slate-500">Las respuestas llegarán a: {replyTo}</p>
            )}
          </div>
        </Card>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          className="btn-primary"
          disabled={
            sendState.kind === 'sending' ||
            selected.size === 0 ||
            !isValidEmail(recipient.trim()) ||
            body.trim().length === 0
          }
          onClick={handleSend}
        >
          {sendState.kind === 'sending' ? 'Enviando…' : 'Enviar correo'}
        </button>
        {selected.size > 0 && (
          <p className="text-sm text-slate-600">
            Destinatario: <strong>{recipient || '—'}</strong> · {selected.size} nota(s)
            {selectedImages.size > 0 && <> · {selectedImages.size} adjunto(s)</>}
          </p>
        )}
      </div>
    </div>
  );
}
