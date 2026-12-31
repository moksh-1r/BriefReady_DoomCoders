import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, GitCompare, Lock, X } from 'lucide-react';
import { ChangeOrderComposer } from './ChangeOrderComposer.jsx';
import { SignOffSheet } from './SignOffSheet.jsx';

function normalizeKey(item) {
  const raw =
    typeof item === 'string'
      ? item
      : item?.quote || item?.text || item?.title || '';
  return raw.trim().toLowerCase().replace(/\s+/g, ' ');
}

function getDisplayLabel(item) {
  if (typeof item === 'string') {
    return item.trim();
  }
  return (item?.text || item?.title || item?.quote || '').trim();
}

function getVerbatimQuote(item) {
  if (typeof item === 'string') {
    return item.trim();
  }
  return (item?.quote || '').trim();
}

function buildDiffCards(previousVersion, currentBrief) {
  if (!previousVersion) {
    return {
      hasPrevious: false,
      added: [],
      confirmed: [],
      removed: [],
      contradictions: [],
      stillUnclear: [],
      stillMissing: [],
      allCards: [],
    };
  }

  const prevConfirmed = Array.isArray(previousVersion.confirmed) ? previousVersion.confirmed : [];
  const prevUnclear = Array.isArray(previousVersion.unclear) ? previousVersion.unclear : [];
  const prevMissing = Array.isArray(previousVersion.missing) ? previousVersion.missing : [];

  const currConfirmed = Array.isArray(currentBrief?.confirmed) ? currentBrief.confirmed : [];
  const currUnclear = Array.isArray(currentBrief?.unclear) ? currentBrief.unclear : [];
  const currMissing = Array.isArray(currentBrief?.missing) ? currentBrief.missing : [];

  const prevConfirmedKeys = new Set(prevConfirmed.map(normalizeKey).filter(Boolean));
  const prevOtherKeys = new Set(
    [...prevUnclear, ...prevMissing].map(normalizeKey).filter(Boolean),
  );
  const currConfirmedKeys = new Set(currConfirmed.map(normalizeKey).filter(Boolean));
  const prevUnclearKeys = new Set(prevUnclear.map(normalizeKey).filter(Boolean));
  const prevMissingKeys = new Set(prevMissing.map(normalizeKey).filter(Boolean));

  const added = [];
  const confirmed = [];

  currConfirmed.forEach((item) => {
    const key = normalizeKey(item);
    if (!key) {
      return;
    }
    if (prevConfirmedKeys.has(key) || prevOtherKeys.has(key)) {
      confirmed.push({
        id: `cf-${item.id || key}`,
        tag: 'CONFIRMED',
        text: getDisplayLabel(item),
        quote: getVerbatimQuote(item),
      });
    } else {
      added.push({
        id: `ad-${item.id || key}`,
        tag: 'ADDED',
        text: getDisplayLabel(item),
        quote: getVerbatimQuote(item),
      });
    }
  });

  const removed = [];
  prevConfirmed.forEach((item) => {
    const key = normalizeKey(item);
    if (!key || currConfirmedKeys.has(key)) {
      return;
    }
    removed.push({
      id: `rm-${item.id || key}`,
      tag: 'REMOVED',
      text: getDisplayLabel(item),
      quote: getVerbatimQuote(item),
    });
  });

  const stillUnclear = currUnclear
    .filter((item) => {
      const key = normalizeKey(item);
      return key && prevUnclearKeys.has(key);
    })
    .map((item) => ({
      id: `su-${item.id || normalizeKey(item)}`,
      tag: 'STILL UNCLEAR',
      text: getDisplayLabel(item),
      quote: getVerbatimQuote(item),
    }));

  const stillMissing = currMissing
    .filter((item) => {
      const key = normalizeKey(item);
      return key && prevMissingKeys.has(key);
    })
    .map((item) => ({
      id: `sm-${item.id || normalizeKey(item)}`,
      tag: 'STILL MISSING',
      text: getDisplayLabel(item),
      quote: getVerbatimQuote(item),
    }));

  const contradictions = Array.isArray(currentBrief?.contradictions)
    ? currentBrief.contradictions.map((item, idx) => ({
        id: `ct-${item.id || idx}`,
        tag: 'CONTRADICTION',
        original: item.original || '',
        updated: item.updated || item.text || '',
        text: getDisplayLabel(item),
        quote: getVerbatimQuote(item),
      }))
    : [];

  return {
    hasPrevious: true,
    added,
    confirmed,
    removed,
    contradictions,
    stillUnclear,
    stillMissing,
    allCards: [
      ...added,
      ...removed,
      ...contradictions,
      ...confirmed,
      ...stillUnclear,
      ...stillMissing,
    ],
  };
}

const TAG_BADGE_STYLES = {
  ADDED: 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40',
  CONFIRMED: 'bg-teal-500/20 text-teal-300 border border-teal-400/40',
  REMOVED: 'bg-red-500/20 text-red-300 border border-red-400/40',
  CONTRADICTION: 'bg-violet-500/20 text-violet-300 border border-violet-400/40',
  'STILL UNCLEAR': 'bg-amber-500/20 text-amber-300 border border-amber-400/40',
  'STILL MISSING': 'bg-rose-500/20 text-rose-300 border border-rose-400/40',
};

export function VersionDiff({ brief }) {
  const previousVersion = brief?.previousVersion || null;
  const savedAt = previousVersion?.savedAt || null;

  const [isPopupOpen, setIsPopupOpen] = useState(Boolean(savedAt));
  const lastSavedAtRef = useRef(savedAt);

  useEffect(() => {
    if (savedAt && savedAt !== lastSavedAtRef.current) {
      setIsPopupOpen(true);
    }
    if (!savedAt) {
      setIsPopupOpen(false);
    }
    lastSavedAtRef.current = savedAt;
  }, [savedAt]);

  const diff = useMemo(
    () => buildDiffCards(previousVersion, brief),
    [previousVersion, brief],
  );

  const composerAdded = diff.added.map((card) => ({
    quote: card.quote || card.text,
    text: card.text,
  }));
  const composerRemoved = diff.removed.map((card) => ({
    quote: card.quote || card.text,
    text: card.text,
  }));

  const hasLockableChanges =
    diff.added.length > 0 ||
    diff.removed.length > 0 ||
    diff.contradictions.length > 0;

  const renderLockButton = () => (
    <button
      type="button"
      disabled={!hasLockableChanges}
      onClick={() => window.print()}
      aria-label={
        hasLockableChanges
          ? 'Lock scope and generate sign-off PDF'
          : 'No scope changes to lock'
      }
      className={`inline-flex h-11 items-center gap-2 rounded-2xl px-4 text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 ${
        hasLockableChanges
          ? 'bg-violet-600 text-white shadow-[0_0_16px_rgba(124,58,237,0.35)] hover:bg-violet-500 cursor-pointer'
          : 'bg-slate-800/60 text-slate-400 border border-slate-700/60 cursor-not-allowed opacity-75'
      }`}
    >
      <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>
        {hasLockableChanges
          ? 'Lock Scope & Generate Sign-Off PDF'
          : 'No scope changes to lock'}
      </span>
    </button>
  );

  return (
    <>
      <section
        className="neu-card p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
        aria-label="Scope version comparison"
      >
        <div className="flex items-start gap-3 min-w-0">
          <span className="neu-inset-deep flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl">
            <GitCompare className="h-5 w-5 text-[var(--teal)]" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className="font-display text-lg font-bold tracking-tight text-[var(--fg)]">
              Scope Changes
            </h3>
            {diff.hasPrevious ? (
              <p className="mt-0.5 text-xs sm:text-sm text-[var(--muted)]">
                {diff.added.length} added · {diff.removed.length} removed
                {diff.contradictions.length > 0
                  ? ` · ${diff.contradictions.length} contradictions`
                  : ''}
                {` · ${diff.confirmed.length} confirmed · ${diff.stillUnclear.length} still unclear · ${diff.stillMissing.length} still missing`}
              </p>
            ) : (
              <p className="mt-0.5 text-xs sm:text-sm text-[var(--muted)]">
                Submit a follow-up reply below to compare scope changes and lock the updated brief.
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 shrink-0">
          {diff.hasPrevious && !isPopupOpen && (
            <button
              type="button"
              onClick={() => setIsPopupOpen(true)}
              className="neu-btn inline-flex h-11 items-center gap-2 px-4 text-sm font-semibold cursor-pointer"
            >
              <Bell className="h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" />
              View diff
            </button>
          )}

          <ChangeOrderComposer
            projectTitle={brief?.title || ''}
            clientName={brief?.clientName || ''}
            addedItems={composerAdded}
            removedItems={composerRemoved}
          />

          {renderLockButton()}
        </div>
      </section>

      {diff.hasPrevious && isPopupOpen && (
        <aside
          role="status"
          aria-live="polite"
          aria-label="Follow-up scope change notification"
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 z-40 sm:w-full sm:max-w-md rounded-2xl border border-slate-700/80 bg-slate-800/95 p-4 sm:p-5 text-slate-100 shadow-[0_0_32px_rgba(15,23,42,0.75)] backdrop-blur-md"
        >
          <div className="flex items-start justify-between gap-3 border-b border-slate-700/80 pb-3">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
              <h4 className="text-sm font-bold text-slate-100">
                {hasLockableChanges ? 'New Scope Changes Detected' : 'Follow-Up Compared — No New Scope'}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setIsPopupOpen(false)}
              aria-label="Dismiss scope change notification"
              className="rounded-lg p-1 text-slate-300 hover:bg-slate-700 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-3 max-h-60 overflow-y-auto space-y-2 pr-1">
            {diff.allCards.length === 0 ? (
              <p className="text-xs text-slate-300">
                No diff items matched between the previous and updated brief.
              </p>
            ) : (
              diff.allCards.map((card) => (
                <div
                  key={card.id}
                  className="rounded-xl border border-slate-700/70 bg-slate-900/70 p-2.5 text-xs"
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide ${
                        TAG_BADGE_STYLES[card.tag] || 'bg-slate-700 text-slate-200'
                      }`}
                    >
                      {card.tag}
                    </span>
                  </div>
                  <p className="text-slate-100 font-medium leading-snug break-words">
                    {card.text}
                  </p>
                  {card.quote && (
                    <p className="mt-1.5 inline-block rounded-md bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300 break-words">
                      “{card.quote}”
                    </p>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="mt-3.5 pt-3 border-t border-slate-700/80 flex flex-wrap items-center justify-end gap-2">
            <ChangeOrderComposer
              projectTitle={brief?.title || ''}
              clientName={brief?.clientName || ''}
              addedItems={composerAdded}
              removedItems={composerRemoved}
            />
            {renderLockButton()}
            <button
              type="button"
              onClick={() => setIsPopupOpen(false)}
              className="h-11 rounded-xl border border-slate-700 bg-slate-800 px-3.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </aside>
      )}

      <SignOffSheet brief={brief} diff={diff} />
    </>
  );
}
