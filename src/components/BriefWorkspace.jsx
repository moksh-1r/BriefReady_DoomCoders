import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  HelpCircle,
  Pencil,
  Plus,
  Printer,
  Trash2,
} from 'lucide-react';
import { buildHighlightedSegments } from '../utils/textHighlight.js';
import { formatFullBriefForCopy, formatQuestionsForCopy } from '../utils/formatExport.js';
import { enrichQuestionsWithReferencePrompts } from '../utils/vagueTermReferencePrompts.js';
import { FollowUpSection } from './FollowUpSection.jsx';
import { ReadinessMeter } from './ReadinessMeter.jsx';
import { VersionDiff } from './VersionDiff.jsx';

function SoftEditable({
  value,
  onChange,
  placeholder = 'Tap to edit…',
  className = '',
  multiline = false,
  inputRef = null,
}) {
  const ref = useRef(null);
  const targetRef = inputRef || ref;

  useEffect(() => {
    if (!multiline || !targetRef.current) return;
    targetRef.current.style.height = 'auto';
    targetRef.current.style.height = `${targetRef.current.scrollHeight}px`;
  }, [value, multiline, targetRef]);

  if (multiline) {
    return (
      <textarea
        ref={targetRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={1}
        className={`w-full resize-none overflow-hidden rounded-xl bg-transparent px-2.5 py-1.5 text-[var(--fg)] transition-shadow focus:outline-none focus:shadow-[var(--neu-in-sm)] focus:ring-2 focus:ring-[var(--accent)] focus:ring-offset-2 focus:ring-offset-[var(--clay)] ${className}`}
      />
    );
  }

  return (
    <input
      ref={targetRef}
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={`w-full rounded-xl bg-transparent px-2.5 py-1.5 text-[var(--fg)] transition-shadow focus:outline-none focus:shadow-[var(--neu-in-sm)] focus:ring-2 focus:ring-[var(--accent)] focus:ring-offset-2 focus:ring-offset-[var(--clay)] ${className}`}
    />
  );
}

const BRIEF_FIELDS = [
  { key: 'projectSummary', label: 'Project Summary' },
  { key: 'targetAudience', label: 'Who is it for?' },
  { key: 'timeline', label: 'Deadline' },
  { key: 'budget', label: 'Budget' },
  { key: 'contentOwnership', label: 'Who provides text & images?' },
  { key: 'definitionOfDone', label: 'When is it done?' },
];

export function BriefWorkspace({
  brief,
  onUpdate,
  activeHighlightId,
  onSelectHighlight,
  saveState,
  onAnalyzeAnother,
  isUpdatingFollowUp,
  onSubmitFollowUp,
}) {
  const [copiedKey, setCopiedKey] = useState(null);
  const titleInputRef = useRef(null);

  const segments = useMemo(
    () => buildHighlightedSegments(brief.rawText, brief.confirmed, brief.unclear),
    [brief.rawText, brief.confirmed, brief.unclear],
  );

  const enrichedQuestions = useMemo(
    () => enrichQuestionsWithReferencePrompts(brief.questions, brief.unclear),
    [brief.questions, brief.unclear],
  );

  const handleCopy = async (key, text) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const updateConfirmed = (id, patch) => {
    onUpdate({
      confirmed: brief.confirmed.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    });
  };
  const removeConfirmed = (id) => {
    onUpdate({ confirmed: brief.confirmed.filter((c) => c.id !== id) });
  };
  const addConfirmed = () => {
    onUpdate({
      confirmed: [
        ...brief.confirmed,
        {
          id: `c-${Date.now().toString(36)}`,
          category: 'Added',
          text: 'New confirmed detail',
          quote: '',
          verified: false,
        },
      ],
    });
  };

  const updateUnclear = (id, patch) => {
    onUpdate({
      unclear: brief.unclear.map((u) => (u.id === id ? { ...u, ...patch } : u)),
    });
  };
  const promoteUnclearToConfirmed = (item) => {
    onUpdate({
      unclear: brief.unclear.filter((u) => u.id !== item.id),
      confirmed: [
        ...brief.confirmed,
        {
          id: `c-${Date.now().toString(36)}`,
          category: item.category || 'Clarified',
          text: item.text,
          quote: item.quote || '',
          verified: Boolean(item.verified),
          start: item.start,
          end: item.end,
        },
      ],
    });
  };
  const removeUnclear = (id) => {
    onUpdate({ unclear: brief.unclear.filter((u) => u.id !== id) });
  };

  const updateMissing = (id, patch) => {
    onUpdate({
      missing: brief.missing.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    });
  };
  const promoteMissingToConfirmed = (item) => {
    const resolvedText =
      item.value && item.value.toLowerCase() !== 'to be confirmed'
        ? `${item.title}: ${item.value}`
        : item.title;
    onUpdate({
      missing: brief.missing.filter((m) => m.id !== item.id),
      confirmed: [
        ...brief.confirmed,
        {
          id: `c-${Date.now().toString(36)}`,
          category: item.category || 'Decided',
          text: resolvedText,
          quote: '',
          verified: false,
        },
      ],
    });
  };
  const removeMissing = (id) => {
    onUpdate({ missing: brief.missing.filter((m) => m.id !== id) });
  };
  const addMissing = () => {
    onUpdate({
      missing: [
        ...brief.missing,
        {
          id: `m-${Date.now().toString(36)}`,
          category: 'Decision',
          title: 'New missing detail',
          whyItMatters: 'Ask your client to clarify this.',
          value: 'To be confirmed',
        },
      ],
    });
  };

  const updateDeliverable = (id, patch) => {
    onUpdate({
      deliverables: brief.deliverables.map((d) => (d.id === id ? { ...d, ...patch } : d)),
    });
  };
  const addDeliverable = () => {
    onUpdate({
      deliverables: [
        ...brief.deliverables,
        { id: `d-${Date.now().toString(36)}`, text: 'New deliverable', done: false, status: 'tbc' },
      ],
    });
  };
  const removeDeliverable = (id) => {
    onUpdate({ deliverables: brief.deliverables.filter((d) => d.id !== id) });
  };

  const updateQuestion = (id, patch) => {
    onUpdate({
      questions: brief.questions.map((q) => (q.id === id ? { ...q, ...patch } : q)),
    });
  };
  const addQuestion = () => {
    onUpdate({
      questions: [
        ...brief.questions,
        {
          id: `q-${Date.now().toString(36)}`,
          priority: 'medium',
          text: 'New question for your client',
        },
      ],
    });
  };
  const removeQuestion = (id) => {
    onUpdate({ questions: brief.questions.filter((q) => q.id !== id) });
  };

  const updateDraftField = (key, value) => {
    onUpdate({
      draftBrief: { ...brief.draftBrief, [key]: value },
    });
  };

  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8 pt-6 pb-24 space-y-10">
      <section className="neu-card p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <SoftEditable
              inputRef={titleInputRef}
              value={brief.title}
              onChange={(val) => onUpdate({ title: val, titleCustomized: true })}
              placeholder="Project title"
              className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight -ml-2"
            />
            <button
              type="button"
              onClick={() => {
                titleInputRef.current?.focus();
                titleInputRef.current?.select?.();
              }}
              className="neu-btn inline-flex h-9 shrink-0 items-center gap-1.5 px-3 text-xs font-semibold cursor-pointer"
              aria-label="Rename project"
              title="Rename project"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Rename
            </button>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs font-medium text-[var(--muted)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[var(--teal)]" />
              {saveState === 'saving' ? 'Saving…' : 'Saved on this device'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleCopy('questions', formatQuestionsForCopy(brief))}
            className="neu-btn inline-flex h-12 items-center gap-2 px-5 text-sm font-semibold cursor-pointer"
          >
            {copiedKey === 'questions' ? (
              <>
                <Check className="h-4 w-4 text-[var(--teal)]" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy Questions
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleCopy('full', formatFullBriefForCopy(brief))}
            className="neu-btn-primary inline-flex h-12 items-center gap-2 px-6 text-sm font-bold cursor-pointer"
          >
            {copiedKey === 'full' ? (
              <>
                <Check className="h-4 w-4" />
                Copied Brief!
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy Full Brief
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            aria-label="Export a print-ready client sign-off sheet"
            className="neu-btn inline-flex h-12 items-center gap-2 px-5 text-sm font-semibold cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            Export Sign-Off Sheet
          </button>
        </div>
      </section>

      <section className="neu-card p-6 sm:p-10" aria-label="Highlighted client message">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[var(--fg)]">
              Your Message, Highlighted
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Tap any colored phrase to see why we marked it.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold">
            <span className="neu-inset-sm inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[var(--hl-green-text)]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--teal)]" />
              Confirmed ({brief.confirmed.length})
            </span>
            <span className="neu-inset-sm inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[var(--hl-yellow-text)]">
              <HelpCircle className="h-3.5 w-3.5 text-[var(--hl-yellow-line)]" />
              Unclear ({brief.unclear.length})
            </span>
            <span className="neu-inset-sm inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[var(--hl-red-text)]">
              <AlertCircle className="h-3.5 w-3.5 text-[var(--hl-red-line)]" />
              Missing ({brief.missing.length})
            </span>
          </div>
        </div>

        <ReadinessMeter
          confirmedCount={brief.confirmed.length}
          unclearCount={brief.unclear.length}
          missingCount={brief.missing.length}
        />

        <div className="neu-inset-deep rounded-3xl p-6 sm:p-8 text-base sm:text-lg leading-[2] text-[var(--fg)] whitespace-pre-wrap break-words">
          {segments.map((seg) => {
            if (seg.type === 'plain') {
              return <span key={seg.key}>{seg.text}</span>;
            }
            const isActive =
              activeHighlightId &&
              (activeHighlightId === seg.itemId || seg.allIds?.includes(activeHighlightId));
            return (
              <mark
                key={seg.key}
                data-hl-id={seg.itemId}
                onClick={() => onSelectHighlight(seg.itemId)}
                title={`${seg.type === 'confirmed' ? 'Confirmed' : 'Unclear'}: ${seg.tooltip || ''}`}
                className={`hl-mark ${
                  seg.type === 'confirmed' ? 'hl-confirmed' : 'hl-unclear'
                } ${isActive ? 'is-active' : ''}`}
              >
                {seg.text}
              </mark>
            );
          })}
        </div>

        {brief.missing.length > 0 && (
          <div className="mt-7">
            <p className="mb-3 text-sm font-semibold text-[var(--hl-red-text)]">
              Missing from this message:
            </p>
            <div className="flex flex-wrap gap-2.5">
              {brief.missing.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectHighlight(m.id)}
                  className={`hl-missing-pill inline-flex h-11 items-center gap-2 rounded-2xl px-4 text-xs font-semibold transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--clay)] cursor-pointer ${
                    activeHighlightId === m.id ? 'ring-2 ring-[var(--hl-red-line)]' : ''
                  }`}
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{m.title}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div
          role="note"
          className="neu-inset-sm mt-7 flex items-start gap-3 rounded-2xl px-4 py-3.5 text-xs sm:text-sm text-[var(--muted)]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-text)]" />
          <p className="leading-relaxed">
            <strong className="font-semibold text-[var(--fg)]">Caution:</strong>{' '}
            This output is generated by AI, and AI can make mistakes. Always review and verify every detail before quoting prices, promising deadlines, or making decisions.
          </p>
        </div>
      </section>

      <VersionDiff brief={brief} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <section className="neu-card p-6 sm:p-7 flex flex-col">
          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="neu-inset-deep flex h-11 w-11 items-center justify-center rounded-2xl">
                <CheckCircle2 className="h-5 w-5 text-[var(--teal)]" />
              </span>
              <h3 className="font-display text-lg font-bold text-[var(--fg)]">
                Confirmed
              </h3>
            </div>
            <button
              type="button"
              onClick={addConfirmed}
              className="neu-btn flex h-10 w-10 items-center justify-center cursor-pointer"
              aria-label="Add confirmed detail"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-4 flex-1">
            {brief.confirmed.length === 0 ? (
              <p className="neu-inset-sm rounded-2xl p-4 text-sm text-[var(--muted)]">
                Nothing confirmed yet. Mark unclear or missing details as confirmed when ready.
              </p>
            ) : (
              brief.confirmed.map((item) => (
                <div
                  key={item.id}
                  onClick={() => onSelectHighlight(item.id)}
                  className={`neu-inset rounded-2xl p-4 transition-all ${
                    activeHighlightId === item.id ? 'ring-2 ring-[var(--hl-green-line)]' : ''
                  }`}
                >
                  <div className="flex items-start gap-1">
                    <SoftEditable
                      value={item.text}
                      onChange={(val) => updateConfirmed(item.id, { text: val })}
                      multiline
                      className="text-sm font-medium leading-snug"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeConfirmed(item.id);
                      }}
                      className="rounded-xl p-2 text-[var(--muted)] hover:text-[var(--hl-red-line)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
                      aria-label="Delete confirmed detail"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  {item.quote && (
                    <span className="mt-2 ml-2 inline-block rounded-lg bg-[var(--hl-green-bg)] px-2.5 py-1 text-xs font-medium text-[var(--hl-green-text)]">
                      “{item.quote}”
                    </span>
                  )}
                </div>
              ))
            )}
          </div>
        </section>

        <section className="neu-card p-6 sm:p-7 flex flex-col">
          <div className="mb-5 flex items-center gap-3">
            <span className="neu-inset-deep flex h-11 w-11 items-center justify-center rounded-2xl">
              <HelpCircle className="h-5 w-5 text-[var(--hl-yellow-line)]" />
            </span>
            <h3 className="font-display text-lg font-bold text-[var(--fg)]">
              Needs Clarity
            </h3>
          </div>

          <div className="space-y-4 flex-1">
            {brief.unclear.length === 0 ? (
              <p className="neu-inset-sm rounded-2xl p-4 text-sm text-[var(--muted)]">
                No unclear wording found.
              </p>
            ) : (
              brief.unclear.map((item) => (
                <div
                  key={item.id}
                  onClick={() => onSelectHighlight(item.id)}
                  className={`neu-inset rounded-2xl p-4 transition-all ${
                    activeHighlightId === item.id ? 'ring-2 ring-[var(--hl-yellow-line)]' : ''
                  }`}
                >
                  <div className="flex items-start gap-1">
                    <SoftEditable
                      value={item.text}
                      onChange={(val) => updateUnclear(item.id, { text: val })}
                      multiline
                      className="text-sm font-medium leading-snug"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeUnclear(item.id);
                      }}
                      className="rounded-xl p-2 text-[var(--muted)] hover:text-[var(--hl-red-line)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
                      aria-label="Delete unclear detail"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  {item.quote && (
                    <span className="mt-1.5 ml-2 inline-block rounded-lg bg-[var(--hl-yellow-bg)] px-2.5 py-1 text-xs font-medium text-[var(--hl-yellow-text)]">
                      “{item.quote}”
                    </span>
                  )}
                  {item.reason && (
                    <p className="mt-2 px-2 text-xs leading-relaxed text-[var(--muted)]">
                      {item.reason}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      promoteUnclearToConfirmed(item);
                    }}
                    className="neu-btn mt-3 ml-2 h-9 px-3.5 text-xs font-semibold text-[var(--hl-green-text)] cursor-pointer"
                  >
                    Mark Confirmed
                  </button>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="neu-card p-6 sm:p-7 flex flex-col">
          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="neu-inset-deep flex h-11 w-11 items-center justify-center rounded-2xl">
                <AlertCircle className="h-5 w-5 text-[var(--hl-red-line)]" />
              </span>
              <h3 className="font-display text-lg font-bold text-[var(--fg)]">
                Missing Details
              </h3>
            </div>
            <button
              type="button"
              onClick={addMissing}
              className="neu-btn flex h-10 w-10 items-center justify-center cursor-pointer"
              aria-label="Add missing detail"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-4 flex-1">
            {brief.missing.length === 0 ? (
              <p className="neu-inset-sm rounded-2xl p-4 text-sm text-[var(--muted)]">
                All key details look covered!
              </p>
            ) : (
              brief.missing.map((item) => (
                <div
                  key={item.id}
                  onClick={() => onSelectHighlight(item.id)}
                  className={`neu-inset rounded-2xl p-4 transition-all ${
                    activeHighlightId === item.id ? 'ring-2 ring-[var(--hl-red-line)]' : ''
                  }`}
                >
                  <div className="flex items-start gap-1">
                    <SoftEditable
                      value={item.title}
                      onChange={(val) => updateMissing(item.id, { title: val })}
                      multiline
                      className="text-sm font-semibold leading-snug"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeMissing(item.id);
                      }}
                      className="rounded-xl p-2 text-[var(--muted)] hover:text-[var(--hl-red-line)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
                      aria-label="Delete missing detail"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <SoftEditable
                    value={item.value}
                    onChange={(val) => updateMissing(item.id, { value: val })}
                    multiline
                    placeholder="Type answer or leave as To be confirmed"
                    className="mt-1.5 text-xs font-medium text-[var(--hl-red-text)]"
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      promoteMissingToConfirmed(item);
                    }}
                    className="neu-btn mt-3 ml-2 h-9 px-3.5 text-xs font-semibold text-[var(--hl-green-text)] cursor-pointer"
                  >
                    Save as Confirmed
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      <section className="neu-card p-6 sm:p-10">
        <div className="mb-6">
          <h3 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[var(--fg)]">
            Draft Project Brief
          </h3>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Click any box to write your own answer.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {BRIEF_FIELDS.map(({ key, label }) => {
            const val = brief.draftBrief?.[key] || '';
            const isTbc = /^to be confirmed$/i.test(val.trim());
            return (
              <div key={key} className="neu-inset rounded-2xl p-4">
                <label className="block px-2.5 text-xs font-bold text-[var(--muted)]">
                  {label}
                </label>
                <SoftEditable
                  value={val}
                  onChange={(v) => updateDraftField(key, v)}
                  multiline
                  placeholder="To be confirmed"
                  className={`mt-1 text-sm leading-relaxed ${
                    isTbc ? 'italic text-[var(--accent-text)] font-medium' : 'font-medium'
                  }`}
                />
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <section className="neu-card p-6 sm:p-8">
          <div className="mb-5 flex items-center justify-between">
            <h3 className="font-display text-xl font-bold tracking-tight text-[var(--fg)]">
              Deliverables Checklist
            </h3>
            <button
              type="button"
              onClick={addDeliverable}
              className="neu-btn inline-flex h-11 items-center gap-1.5 px-4 text-xs font-semibold cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Add
            </button>
          </div>

          <div className="space-y-3.5">
            {brief.deliverables.map((d) => (
              <div key={d.id} className="neu-inset rounded-2xl px-4 py-3 flex items-start gap-3">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={Boolean(d.done)}
                  aria-label={d.done ? 'Mark deliverable incomplete' : 'Mark deliverable complete'}
                  onClick={() => updateDeliverable(d.id, { done: !d.done })}
                  className={`mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer ${
                    d.done
                      ? 'bg-[var(--teal)] text-[#f7fafc] shadow-sm'
                      : 'neu-raised-sm'
                  }`}
                >
                  {d.done && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                </button>
                <SoftEditable
                  value={d.text}
                  onChange={(val) => updateDeliverable(d.id, { text: val })}
                  multiline
                  className={`text-sm leading-snug ${
                    d.done ? 'line-through text-[var(--muted)]' : 'font-medium'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => removeDeliverable(d.id)}
                  className="rounded-xl p-2 text-[var(--muted)] hover:text-[var(--hl-red-line)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
                  aria-label="Remove deliverable"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="neu-card p-6 sm:p-8">
          <div className="mb-5 flex items-center justify-between">
            <h3 className="font-display text-xl font-bold tracking-tight text-[var(--fg)]">
              Questions for Your Client
            </h3>
            <button
              type="button"
              onClick={addQuestion}
              className="neu-btn inline-flex h-11 items-center gap-1.5 px-4 text-xs font-semibold cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Add
            </button>
          </div>

          {enrichedQuestions.length > 0 && (
            <div className="space-y-3.5">
              {enrichedQuestions.map((q) => (
                <div key={q.id} className="neu-inset rounded-2xl px-4 py-3 flex items-start gap-3">
                  <select
                    value={q.priority}
                    onChange={(e) => updateQuestion(q.id, { priority: e.target.value })}
                    aria-label="Question priority"
                    className="neu-raised-sm mt-1 h-8 shrink-0 rounded-xl px-2.5 text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
                    style={{
                      color:
                        q.priority === 'high'
                          ? 'var(--hl-red-text)'
                          : q.priority === 'low'
                          ? 'var(--muted)'
                          : 'var(--hl-yellow-text)',
                    }}
                  >
                    <option value="high">High</option>
                    <option value="medium">Med</option>
                    <option value="low">Low</option>
                  </select>
                  <div className="flex-1 min-w-0">
                    <SoftEditable
                      value={q.displayText}
                      onChange={(val) =>
                        updateQuestion(q.id, { text: val, customEdited: true })
                      }
                      multiline
                      className="text-sm leading-snug font-medium"
                    />
                    {q.hasReferencePrompt && (
                      <span
                        aria-label="Visual reference request"
                        className="mt-1.5 ml-2 inline-flex items-center gap-1 rounded-full bg-[var(--hl-green-bg)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--hl-green-text)]"
                      >
                        <span aria-hidden="true">📎</span>
                        <span>Reference Request</span>
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeQuestion(q.id)}
                    className="rounded-xl p-2 text-[var(--muted)] hover:text-[var(--hl-red-line)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
                    aria-label="Remove question"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <FollowUpSection
        conversation={
          brief.conversation?.length
            ? brief.conversation
            : [
                {
                  id: 'init',
                  label: 'Original message',
                  text: brief.rawText,
                  attachments: [],
                },
              ]
        }
        isSubmitting={isUpdatingFollowUp}
        onSubmitFollowUp={onSubmitFollowUp}
      />

      <div className="flex justify-center pt-2">
        <button
          type="button"
          onClick={onAnalyzeAnother}
          className="neu-btn h-12 px-7 text-sm font-semibold cursor-pointer"
        >
          Check Another Message
        </button>
      </div>

    </div>
  );
}
