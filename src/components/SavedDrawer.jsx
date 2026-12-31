import React, { useMemo, useState } from 'react';
import { Check, Clock, Pencil, Trash2, X } from 'lucide-react';
import { sortByPending } from '../utils/pendingTracker.js';
import { PendingStatusChip } from './PendingStatusChip.jsx';

const SORT_STORAGE_KEY = 'briefready.savedSort';

function loadSavedSort() {
  if (typeof window === 'undefined') {
    return 'recent';
  }
  try {
    const saved = window.localStorage.getItem(SORT_STORAGE_KEY);
    return saved === 'pending' ? 'pending' : 'recent';
  } catch {
    return 'recent';
  }
}

export function SavedDrawer({
  isOpen,
  briefs,
  activeBriefId,
  onClose,
  onSelect,
  onRename,
  onDelete,
  onClearAll,
}) {
  const [editingId, setEditingId] = useState(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [sortMode, setSortMode] = useState(loadSavedSort);

  const displayedBriefs = useMemo(() => {
    if (!Array.isArray(briefs) || briefs.length === 0) {
      return [];
    }
    return sortMode === 'pending' ? sortByPending(briefs) : briefs;
  }, [briefs, sortMode]);

  if (!isOpen) return null;

  const handleChangeSort = (nextMode) => {
    setSortMode(nextMode);
    try {
      window.localStorage.setItem(SORT_STORAGE_KEY, nextMode);
    } catch {
      // Ignore storage quota or privacy-mode errors.
    }
  };

  const startRename = (e, item) => {
    e.stopPropagation();
    setEditingId(item.id);
    setDraftTitle(item.title || '');
  };

  const cancelRename = (e) => {
    if (e) e.stopPropagation();
    setEditingId(null);
    setDraftTitle('');
  };

  const commitRename = async (e, id) => {
    if (e) e.stopPropagation();
    const cleaned = draftTitle.trim();
    if (!cleaned) {
      cancelRename();
      return;
    }
    if (onRename) {
      await onRename(id, cleaned);
    }
    setEditingId(null);
    setDraftTitle('');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Close saved briefs"
        onClick={onClose}
        className="absolute inset-0 bg-[var(--backdrop-tint)] backdrop-blur-xs cursor-pointer"
      />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col neu-drawer">
        <div className="flex items-center justify-between px-6 py-5">
          <div>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-[var(--fg)]">
              Saved Briefs
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Stored privately in your browser
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="neu-btn flex h-12 w-12 items-center justify-center cursor-pointer"
            aria-label="Close drawer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {briefs.length > 0 && (
          <div className="px-6 pb-3 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--muted)]">
              Sort by:
            </span>
            <div
              role="group"
              aria-label="Sort saved briefs"
              className="neu-inset-sm inline-flex items-center rounded-2xl p-1 gap-1"
            >
              <button
                type="button"
                aria-pressed={sortMode === 'recent'}
                onClick={() => handleChangeSort('recent')}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer ${
                  sortMode === 'recent'
                    ? 'neu-raised-sm text-[var(--fg)]'
                    : 'text-[var(--muted)] hover:text-[var(--fg)]'
                }`}
              >
                Recent
              </button>
              <button
                type="button"
                aria-pressed={sortMode === 'pending'}
                onClick={() => handleChangeSort('pending')}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer ${
                  sortMode === 'pending'
                    ? 'neu-raised-sm text-[var(--fg)]'
                    : 'text-[var(--muted)] hover:text-[var(--fg)]'
                }`}
              >
                Most pending
              </button>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-2 space-y-4">
          {displayedBriefs.length === 0 ? (
            <div className="neu-inset rounded-3xl p-8 text-center">
              <p className="font-display text-base font-bold text-[var(--fg)]">
                No saved briefs yet
              </p>
              <p className="mt-1.5 text-sm text-[var(--muted)]">
                Every message you check is saved automatically right here on your device.
              </p>
            </div>
          ) : (
            displayedBriefs.map((item) => {
              const isActive = item.id === activeBriefId;
              const isEditing = editingId === item.id;
              const date = item.updatedAt
                ? new Date(item.updatedAt).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : '';

              return (
                <div
                  key={item.id}
                  onClick={() => {
                    if (!isEditing) onSelect(item);
                  }}
                  className={`rounded-3xl p-5 transition-all cursor-pointer ${
                    isActive ? 'neu-inset-deep ring-2 ring-[var(--accent)]' : 'neu-raised-sm hover:-translate-y-0.5'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    {isEditing ? (
                      <div
                        className="flex flex-1 items-center gap-1.5 min-w-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="text"
                          value={draftTitle}
                          autoFocus
                          aria-label="Rename saved brief"
                          onChange={(e) => setDraftTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              commitRename(e, item.id);
                            } else if (e.key === 'Escape') {
                              e.preventDefault();
                              cancelRename(e);
                            }
                          }}
                          className="neu-input h-9 flex-1 min-w-0 px-3 text-sm font-bold text-[var(--fg)]"
                        />
                        <button
                          type="button"
                          onClick={(e) => commitRename(e, item.id)}
                          aria-label="Save brief name"
                          className="rounded-xl p-1.5 text-[var(--hl-green-text)] hover:bg-[var(--hl-green-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={cancelRename}
                          aria-label="Cancel rename"
                          className="rounded-xl p-1.5 text-[var(--muted)] hover:text-[var(--fg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <p className="font-display text-base font-bold text-[var(--fg)] truncate">
                          {item.title || 'Untitled Brief'}
                        </p>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => startRename(e, item)}
                            className="rounded-xl p-1.5 text-[var(--muted)] hover:text-[var(--accent-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
                            aria-label={`Rename ${item.title || 'brief'}`}
                            title="Rename project"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDelete(item.id);
                            }}
                            className="rounded-xl p-1.5 text-[var(--muted)] hover:text-[var(--hl-red-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
                            aria-label={`Delete ${item.title}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>

                  <p className="mt-1.5 text-xs text-[var(--muted)] line-clamp-2">
                    {item.rawText}
                  </p>

                  <div className="mt-3 flex items-center justify-between text-xs font-semibold">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-lg bg-[var(--hl-green-bg)] px-2 py-0.5 text-[var(--hl-green-text)]">
                        {item.confirmed?.length || 0}
                      </span>
                      <span className="rounded-lg bg-[var(--hl-yellow-bg)] px-2 py-0.5 text-[var(--hl-yellow-text)]">
                        {item.unclear?.length || 0}
                      </span>
                      <span className="rounded-lg bg-[var(--hl-red-bg)] px-2 py-0.5 text-[var(--hl-red-text)]">
                        {item.missing?.length || 0}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[var(--muted)]">
                      <Clock className="h-3.5 w-3.5" />
                      {date}
                    </span>
                  </div>

                  <PendingStatusChip brief={item} />
                </div>
              );
            })
          )}
        </div>

        {briefs.length > 0 && (
          <div className="p-6">
            <button
              type="button"
              onClick={onClearAll}
              className="neu-btn h-12 w-full text-sm font-semibold text-[var(--hl-red-text)] cursor-pointer"
            >
              Clear All Saved Briefs
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
