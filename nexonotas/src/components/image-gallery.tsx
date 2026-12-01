'use client';

import { useState } from 'react';

export type ImageItem = {
  id: string;
  note_id: string;
  storage_path: string;
  mime_type: string | null;
  size_bytes: number | null;
  created_at: string;
  signedUrl: string | null;
};

export function ImageGallery({
  images, readOnly = false,
}: { images: ImageItem[]; readOnly?: boolean }) {
  const [enlarged, setEnlarged] = useState<ImageItem | null>(null);

  if (images.length === 0) return null;

  return (
    <>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {images.map((img) => (
          <li key={img.id} className="bg-white rounded-xl border border-slate-200 p-2">
            <button
              type="button"
              onClick={() => setEnlarged(img)}
              className="block w-full aspect-[4/3] overflow-hidden rounded-lg bg-slate-100"
              aria-label="Ampliar fotografía"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.signedUrl ?? ''}
                alt="Fotografía de la nota"
                className="w-full h-full object-contain"
              />
            </button>
            {img.mime_type && (
              <p className="text-xs text-slate-500 mt-1 px-1">
                {img.mime_type.replace('image/', '').toUpperCase()}
                {img.size_bytes ? ` · ${(img.size_bytes / 1024 / 1024).toFixed(1)} MB` : ''}
                {readOnly ? '' : ' · Enlace temporal seguro'}
              </p>
            )}
          </li>
        ))}
      </ul>

      {enlarged && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Fotografía ampliada"
          onClick={() => setEnlarged(null)}
        >
          <div className="relative max-w-4xl w-full max-h-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={enlarged.signedUrl ?? ''}
              alt="Fotografía ampliada"
              className="w-full max-h-[85vh] object-contain rounded-lg"
            />
            <button
              type="button"
              onClick={() => setEnlarged(null)}
              className="absolute top-2 right-2 btn-secondary"
              aria-label="Cerrar ampliación"
            >
              Cerrar ✕
            </button>
          </div>
        </div>
      )}
    </>
  );
}
