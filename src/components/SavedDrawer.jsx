import React from 'react';
import { Clock, Trash2, X } from 'lucide-react';

export function SavedDrawer({
  isOpen,
  briefs,
  activeBriefId,
  onClose,
  onSelect,
  onDelete,
  onClearAll,
}) {
  if (!isOpen) return null;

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

        <div className="flex-1 overflow-y-auto px-6 py-2 space-y-4">
          {briefs.length === 0 ? (
            <div className="neu-inset rounded-3xl p-8 text-center">
              <p className="font-display text-base font-bold text-[var(--fg)]">
                No saved briefs yet
              </p>
              <p className="mt-1.5 text-sm text-[var(--muted)]">
                Every message you check is saved automatically right here on your device.
              </p>
            </div>
          ) : (
            briefs.map((item) => {
              const isActive = item.id === activeBriefId;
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
                  onClick={() => onSelect(item)}
                  className={`rounded-3xl p-5 transition-all cursor-pointer ${
                    isActive ? 'neu-inset-deep ring-2 ring-[var(--accent)]' : 'neu-raised-sm hover:-translate-y-0.5'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-display text-base font-bold text-[var(--fg)] truncate">
                      {item.title || 'Untitled Brief'}
                    </p>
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
