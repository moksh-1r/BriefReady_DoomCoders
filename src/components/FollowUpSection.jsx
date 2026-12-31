import React, { useState } from 'react';
import { FileText, Image as ImageIcon, Loader2, MessageSquarePlus, Send } from 'lucide-react';
import { AttachmentControls } from './AttachmentControls.jsx';
import { extractTextFromPdf, prepareImageAttachment } from '../utils/fileIngestion.js';

export function FollowUpSection({
  conversation = [],
  isSubmitting,
  onSubmitFollowUp,
}) {
  const [text, setText] = useState('');
  const [images, setImages] = useState([]);
  const [pdfDocs, setPdfDocs] = useState([]);
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [error, setError] = useState('');

  const handlePickPdf = async (file) => {
    setError('');
    setIsProcessingFile(true);
    try {
      const parsed = await extractTextFromPdf(file);
      setPdfDocs((prev) => [
        ...prev,
        { id: `pdf-${Date.now().toString(36)}`, ...parsed },
      ]);
    } catch (err) {
      setError(err?.message || 'Could not read that PDF.');
    } finally {
      setIsProcessingFile(false);
    }
  };

  const handlePickImages = async (files) => {
    setError('');
    setIsProcessingFile(true);
    try {
      const remaining = Math.max(0, 4 - images.length);
      const selected = files.slice(0, remaining);
      const prepared = await Promise.all(selected.map(prepareImageAttachment));
      setImages((prev) => [...prev, ...prepared]);
    } catch (err) {
      setError(err?.message || 'Could not load that image.');
    } finally {
      setIsProcessingFile(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const combinedText = [
      text.trim(),
      ...pdfDocs.map((doc) => `[PDF: ${doc.name}]\n${doc.text}`),
    ]
      .filter(Boolean)
      .join('\n\n')
      .trim();

    if (combinedText.length < 2 && images.length === 0) {
      setError('Add a reply message, upload a PDF, or attach an image.');
      return;
    }

    setError('');
    const ok = await onSubmitFollowUp({
      text: combinedText,
      images: images.map(({ mimeType, data, name }) => ({ mimeType, data, name })),
      attachments: [
        ...pdfDocs.map((d) => ({ name: d.name, kind: 'pdf' })),
        ...images.map((i) => ({ name: i.name, kind: 'image' })),
      ],
    });

    if (ok) {
      setText('');
      setImages([]);
      setPdfDocs([]);
    }
  };

  const canSend =
    !isSubmitting &&
    !isProcessingFile &&
    (text.trim().length >= 2 || pdfDocs.length > 0 || images.length > 0);

  return (
    <section className="neu-card p-6 sm:p-10" aria-label="Follow-up conversation">
      <div className="mb-6 flex items-start gap-4">
        <span className="neu-inset-deep flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl">
          <MessageSquarePlus className="h-5 w-5 text-[var(--accent-text)]" />
        </span>
        <div>
          <h3 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[var(--fg)]">
            Add a Follow-Up
          </h3>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Got a reply from your client, extra notes, a PDF, or a screenshot? Add it here and we’ll update the entire brief using the whole conversation.
          </p>
        </div>
      </div>

      {conversation.length > 0 && (
        <div className="mb-6 space-y-3">
          <p className="text-xs font-bold text-[var(--muted)]">
            Conversation so far ({conversation.length}{' '}
            {conversation.length === 1 ? 'message' : 'messages'})
          </p>
          <div className="space-y-2.5">
            {conversation.map((entry) => (
              <div
                key={entry.id}
                className="neu-inset-sm rounded-2xl px-4 py-3 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <span className="text-xs font-bold text-[var(--accent-text)]">
                    {entry.label}
                  </span>
                  {entry.attachments?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {entry.attachments.map((att, idx) => (
                        <span
                          key={`${entry.id}-${idx}`}
                          className="neu-raised-sm inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium text-[var(--fg)]"
                        >
                          {att.kind === 'pdf' ? (
                            <FileText className="h-3 w-3 text-[var(--accent-text)]" />
                          ) : (
                            <ImageIcon className="h-3 w-3 text-[var(--accent-text)]" />
                          )}
                          {att.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-[var(--fg)] line-clamp-3 whitespace-pre-wrap">
                  {entry.text || 'Image attached'}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <textarea
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (error) setError('');
          }}
          disabled={isSubmitting}
          rows={3}
          placeholder="Paste your client’s reply or add any extra info (e.g., “We need 5 pages by June 10, budget is $2,500, and we will send the photos”)."
          className="neu-input w-full resize-y px-5 py-4 text-sm sm:text-base leading-relaxed min-h-[104px]"
        />

        <div className="flex flex-col gap-4">
          <AttachmentControls
            images={images}
            pdfDocs={pdfDocs}
            isProcessingFile={isProcessingFile}
            disabled={isSubmitting}
            onPickPdf={handlePickPdf}
            onPickImages={handlePickImages}
            onRemovePdf={(id) => setPdfDocs((prev) => prev.filter((d) => d.id !== id))}
            onRemoveImage={(id) => setImages((prev) => prev.filter((i) => i.id !== id))}
          />

          <div>
            <button
              type="submit"
              disabled={!canSend}
              className="neu-btn-primary inline-flex h-12 w-full sm:w-auto items-center justify-center gap-2 px-8 text-sm font-bold cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Updating Brief…
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Update Brief
                </>
              )}
            </button>
          </div>
        </div>

        {error && (
          <p role="alert" className="text-sm font-medium text-[var(--hl-red-text)]">
            {error}
          </p>
        )}
      </form>
    </section>
  );
}
