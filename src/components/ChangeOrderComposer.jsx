import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, Mail, X } from 'lucide-react';
import { ALLOWED_CURRENCIES, buildChangeOrderEmail } from '../utils/changeOrderTemplate.js';

const RATE_STORAGE_KEY = 'briefready.rate';

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function loadSavedRate() {
  if (typeof window === 'undefined') {
    return { rate: '', currency: '₹' };
  }
  try {
    const raw = window.localStorage.getItem(RATE_STORAGE_KEY);
    if (!raw) {
      return { rate: '', currency: '₹' };
    }
    const parsed = JSON.parse(raw);
    const rate = typeof parsed?.rate === 'string' || typeof parsed?.rate === 'number'
      ? String(parsed.rate)
      : '';
    const currency = ALLOWED_CURRENCIES.includes(parsed?.currency)
      ? parsed.currency
      : '₹';
    return { rate, currency };
  } catch {
    return { rate: '', currency: '₹' };
  }
}

export function ChangeOrderComposer({
  projectTitle = '',
  clientName = '',
  addedItems = [],
  removedItems = [],
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [rateState, setRateState] = useState(loadSavedRate);
  const [copied, setCopied] = useState(false);
  const [liveMessage, setLiveMessage] = useState('');

  const triggerRef = useRef(null);
  const modalRef = useRef(null);
  const firstInputRef = useRef(null);
  const copyTimerRef = useRef(null);

  const titleId = useId();
  const rateInputId = useId();
  const currencySelectId = useId();
  const draftTextareaId = useId();

  const draftText = useMemo(
    () =>
      buildChangeOrderEmail({
        projectTitle,
        clientName,
        addedItems,
        removedItems,
        rate: rateState.rate,
        currency: rateState.currency,
      }),
    [projectTitle, clientName, addedItems, removedItems, rateState.rate, rateState.currency],
  );
  const hasScopeChanges = draftText.length > 0;

  useEffect(() => {
    try {
      window.localStorage.setItem(RATE_STORAGE_KEY, JSON.stringify(rateState));
    } catch {
      // Ignore storage quota or privacy-mode errors.
    }
  }, [rateState]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!hasScopeChanges) {
      setLiveMessage('No new scope detected');
    } else {
      setLiveMessage('');
    }
  }, [hasScopeChanges]);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const previousFocus = document.activeElement;
    const focusTimer = setTimeout(() => {
      firstInputRef.current?.focus();
    }, 0);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setIsOpen(false);
        return;
      }

      if (e.key !== 'Tab' || !modalRef.current) {
        return;
      }

      const focusable = Array.from(
        modalRef.current.querySelectorAll(FOCUSABLE_SELECTOR),
      );
      if (focusable.length === 0) {
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      if (previousFocus && typeof previousFocus.focus === 'function') {
        previousFocus.focus();
      } else {
        triggerRef.current?.focus();
      }
    };
  }, [isOpen]);

  const handleCopyDraft = async () => {
    if (!draftText) {
      return;
    }

    try {
      await navigator.clipboard.writeText(draftText);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = draftText;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }

    setCopied(true);
    setLiveMessage('Draft copied to clipboard.');
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = setTimeout(() => {
      setCopied(false);
    }, 2000);
  };

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <button
        ref={triggerRef}
        type="button"
        disabled={!hasScopeChanges}
        onClick={() => setIsOpen(true)}
        className={`inline-flex h-11 items-center gap-2 rounded-2xl px-4 text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 ${
          hasScopeChanges
            ? 'bg-slate-800 text-slate-100 border border-slate-700 shadow-[0_0_18px_rgba(16,185,129,0.2)] hover:border-emerald-400/60 hover:bg-slate-700 cursor-pointer'
            : 'bg-slate-800/60 text-slate-400 border border-slate-700/60 cursor-not-allowed opacity-75'
        }`}
      >
        <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{hasScopeChanges ? 'Draft change request' : 'No new scope detected'}</span>
      </button>

      <div aria-live="polite" className="sr-only">
        {liveMessage}
      </div>

      {isOpen && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsOpen(false);
            }
          }}
        >
          <div
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-700/80 bg-slate-800/95 p-5 sm:p-6 text-slate-100 shadow-[0_0_32px_rgba(15,23,42,0.75)] backdrop-blur-md"
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-700/80 pb-4">
              <div>
                <h2 id={titleId} className="text-lg font-bold tracking-tight text-slate-100">
                  Change-Order Email Draft
                </h2>
                <p className="mt-1 text-xs font-medium text-amber-300">
                  Draft only — nothing is sent automatically. Review before sending.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close change-order composer"
                className="rounded-xl p-2 text-slate-300 hover:bg-slate-700 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-end gap-3">
              <div className="flex-1 min-w-[160px]">
                <label
                  htmlFor={rateInputId}
                  className="mb-1 block text-xs font-semibold text-slate-300"
                >
                  Your hourly rate
                </label>
                <input
                  ref={firstInputRef}
                  id={rateInputId}
                  type="text"
                  inputMode="decimal"
                  value={rateState.rate}
                  onChange={(e) =>
                    setRateState((prev) => ({ ...prev, rate: e.target.value }))
                  }
                  placeholder="Leave blank for [rate]"
                  className="h-10 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/40"
                />
              </div>

              <div className="w-24">
                <label
                  htmlFor={currencySelectId}
                  className="mb-1 block text-xs font-semibold text-slate-300"
                >
                  Currency
                </label>
                <select
                  id={currencySelectId}
                  value={rateState.currency}
                  onChange={(e) =>
                    setRateState((prev) => ({ ...prev, currency: e.target.value }))
                  }
                  className="h-10 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 text-sm font-semibold text-slate-100 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/40 cursor-pointer"
                >
                  {ALLOWED_CURRENCIES.map((symbol) => (
                    <option key={symbol} value={symbol}>
                      {symbol}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-4 flex-1 min-h-0 flex flex-col">
              <label
                htmlFor={draftTextareaId}
                className="mb-1 block text-xs font-semibold text-slate-300"
              >
                Email draft (read-only)
              </label>
              <textarea
                id={draftTextareaId}
                readOnly
                value={draftText}
                className="h-72 max-h-[48vh] w-full resize-none overflow-y-auto rounded-xl border border-slate-700 bg-slate-900/90 p-3.5 font-mono text-xs sm:text-sm leading-relaxed text-slate-100 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/40"
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-700/80 pt-4">
              <span className="text-xs text-slate-400" aria-live="polite">
                {copied ? 'Draft copied to clipboard.' : 'Replace [hours] and [your name] before sending.'}
              </span>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="h-10 rounded-xl border border-slate-700 bg-slate-800 px-4 text-sm font-semibold text-slate-200 hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={handleCopyDraft}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-500 px-4 text-sm font-bold text-slate-950 shadow-[0_0_16px_rgba(16,185,129,0.35)] hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4" aria-hidden="true" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      Copy draft
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
