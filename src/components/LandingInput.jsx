import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  MessageSquareText,
  Sparkles,
} from 'lucide-react';
import { SAMPLE_REQUESTS } from '../utils/formatExport.js';
import { AttachmentControls } from './AttachmentControls.jsx';
import { extractTextFromPdf, prepareImageAttachment } from '../utils/fileIngestion.js';

export function LandingInput({
  value,
  onChange,
  onSubmit,
  onSelectSample,
  images,
  pdfDocs,
  onAddPdf,
  onRemovePdf,
  onAddImages,
  onRemoveImage,
  isLoading,
  error,
  onError,
}) {
  const textareaRef = useRef(null);
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [exampleIndex, setExampleIndex] = useState(0);

  const handleTryExample = () => {
    const sample = SAMPLE_REQUESTS[exampleIndex % SAMPLE_REQUESTS.length];
    onSelectSample(sample.text);
    setExampleIndex((prev) => (prev + 1) % SAMPLE_REQUESTS.length);
  };

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(Math.max(el.scrollHeight, 132), 260)}px`;
  }, [value]);

  const handleKeyDown = (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      if (!isLoading && (value.trim().length >= 3 || pdfDocs.length > 0 || images.length > 0)) {
        onSubmit();
      }
    }
  };

  const handlePickPdf = async (file) => {
    onError('');
    setIsProcessingFile(true);
    try {
      const parsed = await extractTextFromPdf(file);
      onAddPdf({ id: `pdf-${Date.now().toString(36)}`, ...parsed });
    } catch (err) {
      onError(err?.message || 'Could not read that PDF.');
    } finally {
      setIsProcessingFile(false);
    }
  };

  const handlePickImages = async (files) => {
    onError('');
    setIsProcessingFile(true);
    try {
      const remaining = Math.max(0, 4 - images.length);
      const selected = files.slice(0, remaining);
      const prepared = await Promise.all(selected.map(prepareImageAttachment));
      onAddImages(prepared);
    } catch (err) {
      onError(err?.message || 'Could not load that image.');
    } finally {
      setIsProcessingFile(false);
    }
  };

  const canSubmit =
    !isLoading &&
    !isProcessingFile &&
    (value.trim().length >= 3 || pdfDocs.length > 0 || images.length > 0);

  return (
    <div className="mx-auto max-w-7xl px-5 sm:px-8 pt-10 pb-20 lg:pt-16 lg:pb-28">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-7">
          <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl font-extrabold leading-[1.06] tracking-tight text-[var(--fg)]">
            Turn messy messages into{' '}
            <span className="text-[var(--accent-text)]">clear briefs.</span>
          </h1>

          <p className="mt-6 max-w-xl text-base sm:text-lg leading-relaxed text-[var(--muted)]">
            Paste any client email or chat — or upload a PDF or screenshot. We
            highlight what is{' '}
            <span className="font-semibold text-[var(--hl-green-text)]">confirmed</span>, what
            is <span className="font-semibold text-[var(--hl-yellow-text)]">unclear</span>, and
            what is <span className="font-semibold text-[var(--hl-red-text)]">missing</span>{' '}
            so you never guess project details.
          </p>
        </div>

        <div className="lg:col-span-5 flex justify-center">
          <div className="group animate-soft-float neu-raised flex h-64 w-64 sm:h-72 sm:w-72 items-center justify-center rounded-full p-7 transition-transform duration-500 hover:scale-105">
            <div className="neu-inset-deep flex h-full w-full items-center justify-center rounded-full p-7">
              <div className="neu-raised flex h-full w-full items-center justify-center rounded-full p-6 transition-transform duration-500 group-hover:rotate-12">
                <img
                  src="/logo.png"
                  alt="BriefReady paper plane"
                  width="112"
                  height="112"
                  decoding="async"
                  className="theme-logo h-24 w-24 sm:h-28 sm:w-28 object-contain opacity-90"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="neu-card mt-12 p-6 sm:p-10">
        <label
          htmlFor="request-input"
          className="font-display block text-lg sm:text-xl font-bold tracking-tight text-[var(--fg)]"
        >
          Paste your client’s message, or upload a PDF / image
        </label>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Everything stays private in your browser. PDFs are read locally on your device.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (canSubmit) onSubmit();
          }}
          className="mt-6 space-y-5"
        >
          <textarea
            id="request-input"
            ref={textareaRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isLoading}
            placeholder="Example: Hi! Can you build a modern website quickly with a contact form for our bakery?"
            className="neu-input w-full resize-none px-6 py-5 text-base leading-relaxed min-h-[132px]"
          />

          <AttachmentControls
            images={images}
            pdfDocs={pdfDocs}
            isProcessingFile={isProcessingFile}
            disabled={isLoading}
            onPickPdf={handlePickPdf}
            onPickImages={handlePickImages}
            onRemovePdf={onRemovePdf}
            onRemoveImage={onRemoveImage}
          />

          {error && (
            <p role="alert" className="text-sm font-medium text-[var(--hl-red-text)]">
              {error}
            </p>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
            <button
              type="button"
              onClick={handleTryExample}
              disabled={isLoading}
              className="neu-btn inline-flex h-12 items-center justify-center gap-2 px-5 text-sm font-semibold text-[var(--fg)] cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4 text-[var(--accent-text)]" />
              Try an Example
            </button>

            <button
              type="submit"
              disabled={!canSubmit}
              className="neu-btn-primary inline-flex h-12 shrink-0 items-center justify-center gap-2 px-8 text-sm font-bold cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Checking…
                </>
              ) : (
                <>
                  Analyze Request
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8">
        {[
          {
            icon: MessageSquareText,
            title: '1. Paste or upload',
            text: 'Drop in a chat, email, PDF document, or screenshot — no formatting needed.',
          },
          {
            icon: CheckCircle2,
            title: '2. See what’s clear or missing',
            text: 'We color-code confirmed facts, unclear words, and missing decisions right inside the text.',
          },
          {
            icon: ClipboardCheck,
            title: '3. Edit, follow up & copy',
            text: 'Add client replies anytime to update the whole brief, save locally, and copy ready-to-send questions.',
          },
        ].map(({ icon: Icon, title, text }) => (
          <div key={title} className="neu-card neu-card-hover p-8">
            <div className="neu-inset-deep mb-6 flex h-14 w-14 items-center justify-center rounded-2xl">
              <Icon className="h-6 w-6 text-[var(--accent-text)]" />
            </div>
            <h2 className="font-display text-lg font-bold tracking-tight text-[var(--fg)]">
              {title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
