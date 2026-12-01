'use client';

import { useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_BYTES } from '@/lib/validations';
import { Alert } from '@/components/ui';
import { ImageGallery, type ImageItem } from './image-gallery';

type TranscriptionState =
  | { kind: 'idle' }
  | { kind: 'working'; imageId: string }
  | { kind: 'done'; imageId: string; original: string }
  | { kind: 'error'; imageId: string; message: string };

export function ImageManager({ noteId, images: initial }: { noteId: string; images: ImageItem[] }) {
  const supabase = createClient();
  const [images, setImages] = useState<ImageItem[]>(initial);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [transcription, setTranscription] = useState<TranscriptionState>({ kind: 'idle' });
  const fileRef = useRef<HTMLInputElement>(null);

  async function refreshSignedUrl(path: string): Promise<string | null> {
    const { data } = await supabase.storage.from('note-images').createSignedUrl(path, 3600);
    return data?.signedUrl ?? null;
  }

  async function handleUpload(file: File) {
    setError(null);
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError('Formato no válido. Usa JPEG, PNG o WebP.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError('La imagen supera el límite de 10 MB.');
      return;
    }

    setUploading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setError('Sesión caducada. Vuelve a iniciar sesión; nada se ha guardado.'); return; }

      const ext = file.name.split('.').pop()?.toLowerCase() ?? 'jpg';
      const path = `${user.id}/${crypto.randomUUID()}.${ext}`;

      const { error: upErr } = await supabase.storage
        .from('note-images')
        .upload(path, file, { contentType: file.type, cacheControl: '3600' });
      if (upErr) { setError('No se ha podido subir la fotografía. Inténtalo de nuevo.'); return; }

      const { data: row, error: dbErr } = await supabase
        .from('images')
        .insert({ note_id: noteId, storage_path: path, mime_type: file.type, size_bytes: file.size })
        .select('*')
        .single();
      if (dbErr || !row) { setError('La imagen se subió pero no se pudo registrar. Inténtalo de nuevo.'); return; }

      const signedUrl = await refreshSignedUrl(path);
      setImages((prev) => [...prev, { ...row, signedUrl }]);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  async function handleDelete(img: ImageItem) {
    setError(null);
    const { error: stErr } = await supabase.storage.from('note-images').remove([img.storage_path]);
    const { error: dbErr } = await supabase.from('images').delete().eq('id', img.id);
    if (stErr || dbErr) { setError('No se ha podido eliminar la fotografía. Inténtalo de nuevo.'); return; }
    setImages((prev) => prev.filter((i) => i.id !== img.id));
  }

  async function handleTranscribe(img: ImageItem) {
    setError(null);
    setTranscription({ kind: 'working', imageId: img.id });
    try {
      const res = await fetch('/api/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageId: img.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTranscription({ kind: 'error', imageId: img.id, message: data.error ?? 'Error de transcripción.' });
        return;
      }
      setTranscription({ kind: 'done', imageId: img.id, original: data.originalText ?? '' });
    } catch {
      setTranscription({ kind: 'error', imageId: img.id, message: 'No hemos podido transcribir la imagen. Puedes reintentarlo o escribir el texto. La fotografía se conserva.' });
    }
  }

  function insertIntoNote() {
    // El formulario de la nota usa inputs no controlados + Server Action:
    // escribir directamente en el DOM conserva el valor al enviar el formulario.
    if (transcription.kind !== 'done') return;
    const el = document.getElementById('reviewed_content') as HTMLTextAreaElement | null;
    if (!el) return;
    const current = el.value.trim();
    el.value = current ? `${current}\n${transcription.original}` : transcription.original;
    setTranscription({ kind: 'idle' });
  }

  return (
    <div className="space-y-4">
      {error && <Alert variant="error">{error}</Alert>}

      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          className="hidden"
          aria-label="Seleccionar fotografía"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleUpload(file);
          }}
        />
        <button type="button" className="btn-primary" disabled={uploading}
          onClick={() => fileRef.current?.click()}>
          {uploading ? 'Subiendo…' : '📷 Tomar o seleccionar fotografía'}
        </button>
        <p className="text-xs text-slate-500">
          JPEG, PNG o WebP · máx. 10 MB · almacenamiento privado
        </p>
      </div>

      {images.map((img) => (
        <div key={img.id} className="space-y-3 border border-slate-200 rounded-xl p-3 bg-white">
          <div className="flex flex-wrap items-start gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img.signedUrl ?? ''} alt="Vista previa de la fotografía"
              className="w-40 h-32 object-contain rounded-lg bg-slate-100" />
            <div className="flex flex-wrap gap-2 pt-1">
              <button type="button" className="btn-secondary"
                disabled={transcription.kind === 'working'}
                onClick={() => handleTranscribe(img)}>
                {transcription.kind === 'working' && transcription.imageId === img.id
                  ? 'Transcribiendo la imagen…'
                  : '✨ Transcribir con IA'}
              </button>
              <button type="button" className="btn-secondary"
                onClick={() => fileRef.current?.click()}>
                Sustituir
              </button>
              <button type="button" className="btn-danger" onClick={() => handleDelete(img)}>
                Quitar
              </button>
            </div>
          </div>

          {transcription.imageId === img.id && transcription.kind === 'done' && (
            <div className="space-y-2">
              <p className="text-sm font-medium">Transcripción propuesta (editable antes de usarla):</p>
              <textarea
                className="input"
                rows={6}
                value={transcription.original}
                onChange={(e) => setTranscription({ kind: 'done', imageId: img.id, original: e.target.value })}
                aria-label="Texto transcrito propuesto"
              />
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" className="btn-primary" onClick={insertIntoNote}>
                  Insertar en la nota (revisa nombres, fechas e importes antes de guardar)
                </button>
                <button type="button" className="btn-secondary"
                  onClick={() => setTranscription({ kind: 'idle' })}>
                  Descartar
                </button>
              </div>
            </div>
          )}

          {transcription.imageId === img.id && transcription.kind === 'error' && (
            <Alert variant="warning">
              {transcription.message}{' '}
              <button type="button" className="underline font-medium"
                onClick={() => handleTranscribe(img)}>
                Reintentar
              </button>
              {' o escribe el texto manualmente. La fotografía se conserva.'}
            </Alert>
          )}
        </div>
      ))}

      {images.length > 0 && (
        <ImageGallery images={images} readOnly />
      )}
    </div>
  );
}
