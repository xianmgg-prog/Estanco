'use client';

import { useState, useTransition } from 'react';
import { deleteNoteAction } from '@/lib/actions/notes';

export function DeleteNoteButton({ noteId, clientId }: { noteId: string; clientId: string }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  if (!confirming) {
    return (
      <button type="button" className="btn-danger" onClick={() => setConfirming(true)}>
        Eliminar nota
      </button>
    );
  }
  return (
    <div className="flex items-center gap-2">
      <span className="text-sm text-error">¿Eliminar esta nota y sus fotografías? Esta acción no se puede deshacer.</span>
      <button type="button" className="btn-danger" disabled={pending}
        onClick={() => startTransition(() => deleteNoteAction(noteId, clientId))}>
        {pending ? 'Eliminando…' : 'Sí, eliminar'}
      </button>
      <button type="button" className="btn-secondary" onClick={() => setConfirming(false)}>
        Cancelar
      </button>
    </div>
  );
}
