import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { AlertTriangle, ArrowUpRight, Github, X } from 'lucide-react';
import {
  clearAllBriefs,
  db,
  deleteBriefRecord,
  saveBriefRecord,
} from './db/briefsDb.js';
import { Header } from './components/Header.jsx';
import { LandingInput } from './components/LandingInput.jsx';
import { BriefWorkspace } from './components/BriefWorkspace.jsx';
import { SavedDrawer } from './components/SavedDrawer.jsx';
import { deriveProjectTitle } from './utils/projectTitle.js';

export default function App() {
  const [inputText, setInputText] = useState('');
  const [images, setImages] = useState([]);
  const [pdfDocs, setPdfDocs] = useState([]);
  const [activeBrief, setActiveBrief] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isUpdatingFollowUp, setIsUpdatingFollowUp] = useState(false);
  const [error, setError] = useState('');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activeHighlightId, setActiveHighlightId] = useState(null);
  const [saveState, setSaveState] = useState('saved');
  const [fallbackNotice, setFallbackNotice] = useState(null);
  const [theme, setTheme] = useState(() => {
    if (typeof window === 'undefined') return 'light';
    try {
      const saved = localStorage.getItem('briefready-theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {}
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  const saveTimerRef = useRef(null);
  const noticeTimerRef = useRef(null);

  const savedBriefs = useLiveQuery(
    () => db.briefs.orderBy('updatedAt').reverse().toArray(),
    [],
    [],
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#23272f' : '#E0E5EC');
  }, [theme]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e) => {
      try {
        if (localStorage.getItem('briefready-theme')) return;
      } catch {}
      setTheme(e.matches ? 'dark' : 'light');
    };
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem('briefready-theme', next);
      } catch {}
      return next;
    });
  }, []);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, []);

  const showFallbackNoticeIfNeeded = useCallback((meta) => {
    if (!meta?.mode || meta.mode === 'gemini') {
      setFallbackNotice(null);
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
      return;
    }
    const message =
      meta.notice ||
      'Gemini API was not used for this analysis. Used the built-in offline analyzer instead.';
    setFallbackNotice(message);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => {
      setFallbackNotice(null);
    }, 7000);
  }, []);

  const scheduleLocalSave = useCallback((record) => {
    setSaveState('saving');
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(async () => {
      try {
        await saveBriefRecord(record);
        setSaveState('saved');
      } catch (err) {
        console.error('Local save failed:', err);
      }
    }, 250);
  }, []);

  const handleAnalyze = useCallback(async () => {
    const combinedText = [
      inputText.trim(),
      ...pdfDocs.map((doc) => `[PDF: ${doc.name}]\n${doc.text}`),
    ]
      .filter(Boolean)
      .join('\n\n')
      .trim();

    if (combinedText.length < 3 && images.length === 0) {
      setError('Please paste a message, upload a PDF, or attach an image.');
      return;
    }

    setError('');
    setIsLoading(true);
    setActiveHighlightId(null);

    try {
      const payloadImages = images.map(({ mimeType, data, name }) => ({
        mimeType,
        data,
        name,
      }));

      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: combinedText, images: payloadImages }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not check this message. Please try again.');
      }

      const attachments = [
        ...pdfDocs.map((d) => ({ name: d.name, kind: 'pdf' })),
        ...images.map((i) => ({ name: i.name, kind: 'image' })),
      ];

      const finalSourceText = data.sourceText || combinedText;
      const now = new Date().toISOString();
      const id = `brief-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const record = {
        id,
        rawText: finalSourceText,
        conversation: [
          {
            id: `msg-${Date.now().toString(36)}`,
            label: 'Original message',
            text: data.extractedText
              ? combinedText
                ? `${combinedText}\n\n[From image]\n${data.extractedText}`
                : data.extractedText
              : combinedText,
            attachments,
            createdAt: now,
          },
        ],
        title: deriveProjectTitle(finalSourceText, data.title, data.meta?.mode),
        titleCustomized: false,
        confirmed: data.confirmed || [],
        unclear: data.unclear || [],
        missing: data.missing || [],
        deliverables: data.deliverables || [],
        questions: data.questions || [],
        draftBrief: data.draftBrief || {},
        stats: data.stats || {},
        meta: data.meta || {},
        createdAt: now,
        updatedAt: now,
      };

      await saveBriefRecord(record);
      setActiveBrief(record);
      showFallbackNoticeIfNeeded(data.meta);
      setInputText('');
      setImages([]);
      setPdfDocs([]);
      setSaveState('saved');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err?.message || 'Something went wrong while checking the message.');
    } finally {
      setIsLoading(false);
    }
  }, [inputText, pdfDocs, images, showFallbackNoticeIfNeeded]);

  const handleSubmitFollowUp = useCallback(
    async ({ text, images: followImages, attachments }) => {
      if (!activeBrief) return false;
      setIsUpdatingFollowUp(true);
      setError('');

      try {
        const existingConversation = activeBrief.conversation?.length
          ? activeBrief.conversation
          : [
              {
                id: 'init',
                label: 'Original message',
                text: activeBrief.rawText,
                attachments: [],
                createdAt: activeBrief.createdAt,
              },
            ];

        const nextNumber = existingConversation.length;
        const followLabel = `Follow-up #${nextNumber}`;

        const combinedConversationText = [
          ...existingConversation.map((m) => `[${m.label}]\n${m.text}`),
          text ? `[${followLabel}]\n${text}` : `[${followLabel}]\n(See attached image)`,
        ].join('\n\n');

        const res = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: combinedConversationText,
            images: followImages,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Could not apply follow-up. Please try again.');
        }

        const entryText = data.extractedText
          ? text
            ? `${text}\n\n[From image]\n${data.extractedText}`
            : data.extractedText
          : text;

        const updatedConversation = [
          ...existingConversation,
          {
            id: `msg-${Date.now().toString(36)}`,
            label: followLabel,
            text: entryText,
            attachments,
            createdAt: new Date().toISOString(),
          },
        ];

        const updatedRecord = {
          ...activeBrief,
          previousVersion: {
            confirmed: activeBrief.confirmed || [],
            unclear: activeBrief.unclear || [],
            missing: activeBrief.missing || [],
            savedAt: new Date().toISOString(),
          },
          rawText: data.sourceText || combinedConversationText,
          conversation: updatedConversation,
          title: activeBrief.titleCustomized
            ? activeBrief.title
            : deriveProjectTitle(
                data.sourceText || combinedConversationText,
                data.title || activeBrief.title,
                data.meta?.mode,
              ),
          confirmed: data.confirmed || [],
          unclear: data.unclear || [],
          missing: data.missing || [],
          deliverables: data.deliverables || [],
          questions: data.questions || [],
          draftBrief: data.draftBrief || {},
          stats: data.stats || {},
          meta: data.meta || {},
          updatedAt: new Date().toISOString(),
        };

        await saveBriefRecord(updatedRecord);
        setActiveBrief(updatedRecord);
        showFallbackNoticeIfNeeded(data.meta);
        setActiveHighlightId(null);
        setSaveState('saved');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return true;
      } catch (err) {
        setError(err?.message || 'Could not update the brief with that follow-up.');
        return false;
      } finally {
        setIsUpdatingFollowUp(false);
      }
    },
    [activeBrief, showFallbackNoticeIfNeeded],
  );

  const handleUpdateBrief = useCallback(
    (patch) => {
      setActiveBrief((prev) => {
        if (!prev) return prev;
        const next = { ...prev, ...patch, updatedAt: new Date().toISOString() };
        scheduleLocalSave(next);
        return next;
      });
    },
    [scheduleLocalSave],
  );

  const handleSelectHighlight = useCallback((id) => {
    setActiveHighlightId((prev) => (prev === id ? null : id));
    const el = document.querySelector(`[data-hl-id="${id}"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, []);

  const handleSelectSample = useCallback((sampleText) => {
    setInputText(sampleText);
    setError('');
  }, []);

  const handleOpenSavedBrief = useCallback((item) => {
    setActiveBrief(item);
    setActiveHighlightId(null);
    setIsDrawerOpen(false);
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleRenameBrief = useCallback(async (id, newTitle) => {
    const cleaned = String(newTitle || '').trim();
    if (!cleaned) return;
    const target = await db.briefs.get(id);
    if (target) {
      const updated = { ...target, title: cleaned, titleCustomized: true };
      await saveBriefRecord(updated);
    }
    setActiveBrief((prev) =>
      prev?.id === id
        ? { ...prev, title: cleaned, titleCustomized: true, updatedAt: new Date().toISOString() }
        : prev,
    );
  }, []);

  const handleDeleteSavedBrief = useCallback(async (id) => {
    await deleteBriefRecord(id);
    setActiveBrief((prev) => (prev?.id === id ? null : prev));
  }, []);

  const handleClearAll = useCallback(async () => {
    await clearAllBriefs();
    setActiveBrief(null);
    setIsDrawerOpen(false);
  }, []);

  const handleNewBrief = useCallback(() => {
    setActiveBrief(null);
    setActiveHighlightId(null);
    setImages([]);
    setPdfDocs([]);
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="min-h-screen bg-[var(--clay)] text-[var(--fg)] transition-colors duration-300">
      <Header
        savedCount={savedBriefs?.length || 0}
        hasActiveBrief={Boolean(activeBrief)}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onOpenSaved={() => setIsDrawerOpen(true)}
        onNewBrief={handleNewBrief}
      />

      {fallbackNotice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-2xl border border-amber-400/50 bg-slate-900/95 px-4 py-3 text-slate-100 shadow-[0_12px_32px_rgba(15,23,42,0.65)] backdrop-blur-md flex items-start gap-3"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
          <p className="flex-1 text-xs sm:text-sm leading-snug break-words">
            {fallbackNotice}
          </p>
          <button
            type="button"
            onClick={() => {
              if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
              setFallbackNotice(null);
            }}
            aria-label="Dismiss analyzer notice"
            className="rounded-lg p-1 text-slate-300 hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <main>
        {!activeBrief ? (
          <LandingInput
            value={inputText}
            onChange={(val) => {
              setInputText(val);
              if (error) setError('');
            }}
            onSubmit={handleAnalyze}
            onSelectSample={handleSelectSample}
            images={images}
            pdfDocs={pdfDocs}
            onAddPdf={(doc) => setPdfDocs((prev) => [...prev, doc])}
            onRemovePdf={(id) => setPdfDocs((prev) => prev.filter((d) => d.id !== id))}
            onAddImages={(imgs) => setImages((prev) => [...prev, ...imgs])}
            onRemoveImage={(id) => setImages((prev) => prev.filter((i) => i.id !== id))}
            isLoading={isLoading}
            error={error}
            onError={setError}
          />
        ) : (
          <BriefWorkspace
            brief={activeBrief}
            onUpdate={handleUpdateBrief}
            activeHighlightId={activeHighlightId}
            onSelectHighlight={handleSelectHighlight}
            saveState={saveState}
            onAnalyzeAnother={handleNewBrief}
            isUpdatingFollowUp={isUpdatingFollowUp}
            onSubmitFollowUp={handleSubmitFollowUp}
          />
        )}
      </main>

      <footer className="mx-auto max-w-7xl px-5 sm:px-8 pb-12 pt-4 space-y-8">
        <div className="neu-card p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <span className="neu-inset-deep flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl">
              <Github className="h-6 w-6 text-[var(--fg)]" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold tracking-tight text-[var(--fg)]">
                Open Source on GitHub
              </h2>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Explore the source code, report issues, or inspect our zero-assumption brief pipeline.
              </p>
            </div>
          </div>

          <a
            href="https://github.com/moksh-1r/BriefReady_DoomCoders"
            target="_blank"
            rel="noopener noreferrer"
            className="neu-btn inline-flex h-12 shrink-0 items-center justify-center gap-2 px-6 text-sm font-semibold text-[var(--fg)]"
          >
            <Github className="h-4 w-4 text-[var(--accent-text)]" />
            View on GitHub
            <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>

        <p className="text-center text-xs font-medium text-[var(--muted)]">
          BriefReady · Built by Doom Coders for MeetAndHack · Your briefs are stored only on your device
        </p>
      </footer>

      <SavedDrawer
        isOpen={isDrawerOpen}
        briefs={savedBriefs || []}
        activeBriefId={activeBrief?.id}
        onClose={() => setIsDrawerOpen(false)}
        onSelect={handleOpenSavedBrief}
        onRename={handleRenameBrief}
        onDelete={handleDeleteSavedBrief}
        onClearAll={handleClearAll}
      />
    </div>
  );
}
