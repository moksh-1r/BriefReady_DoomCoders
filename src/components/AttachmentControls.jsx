import React, { useRef } from 'react';
import { FileText, Image as ImageIcon, Loader2, X } from 'lucide-react';

export function AttachmentControls({
  images = [],
  pdfDocs = [],
  isProcessingFile = false,
  onPickPdf,
  onPickImages,
  onRemoveImage,
  onRemovePdf,
  disabled = false,
}) {
  const pdfInputRef = useRef(null);
  const imgInputRef = useRef(null);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2.5">
        <input
          ref={pdfInputRef}
          type="file"
          accept=".pdf,application/pdf"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onPickPdf(file);
            e.target.value = '';
          }}
        />
        <input
          ref={imgInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          multiple
          className="hidden"
          onChange={(e) => {
            const files = Array.from(e.target.files || []);
            if (files.length) onPickImages(files);
            e.target.value = '';
          }}
        />

        <button
          type="button"
          disabled={disabled || isProcessingFile}
          onClick={() => pdfInputRef.current?.click()}
          className="neu-btn inline-flex h-11 items-center gap-2 px-4 text-xs font-semibold cursor-pointer disabled:opacity-50"
        >
          {isProcessingFile ? (
            <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-text)]" />
          ) : (
            <FileText className="h-4 w-4 text-[var(--accent-text)]" />
          )}
          Upload PDF
        </button>

        <button
          type="button"
          disabled={disabled || isProcessingFile || images.length >= 4}
          onClick={() => imgInputRef.current?.click()}
          className="neu-btn inline-flex h-11 items-center gap-2 px-4 text-xs font-semibold cursor-pointer disabled:opacity-50"
        >
          <ImageIcon className="h-4 w-4 text-[var(--accent-text)]" />
          Upload Image
        </button>
      </div>

      {(pdfDocs.length > 0 || images.length > 0) && (
        <div className="flex flex-wrap gap-2.5">
          {pdfDocs.map((doc) => (
            <div
              key={doc.id}
              className="neu-inset-sm inline-flex items-center gap-2 rounded-2xl px-3.5 py-2 text-xs font-medium text-[var(--fg)]"
            >
              <FileText className="h-4 w-4 text-[var(--accent-text)] shrink-0" />
              <span className="max-w-[180px] truncate">{doc.name}</span>
              <span className="text-[var(--muted)]">({doc.pageCount}p)</span>
              <button
                type="button"
                onClick={() => onRemovePdf(doc.id)}
                className="rounded-full p-0.5 text-[var(--muted)] hover:text-[var(--hl-red-text)] cursor-pointer"
                aria-label={`Remove ${doc.name}`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}

          {images.map((img) => (
            <div
              key={img.id}
              className="neu-inset-sm inline-flex items-center gap-2 rounded-2xl pl-2 pr-3 py-1.5 text-xs font-medium text-[var(--fg)]"
            >
              <img
                src={img.previewUrl}
                alt={img.name}
                className="h-7 w-7 rounded-lg object-cover"
              />
              <span className="max-w-[160px] truncate">{img.name}</span>
              <button
                type="button"
                onClick={() => onRemoveImage(img.id)}
                className="rounded-full p-0.5 text-[var(--muted)] hover:text-[var(--hl-red-text)] cursor-pointer"
                aria-label={`Remove ${img.name}`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
