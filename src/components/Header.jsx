import React, { useState } from 'react';
import { Bookmark, Menu, Moon, Plus, Sun, X } from 'lucide-react';

export function Header({
  savedCount,
  hasActiveBrief,
  aiStatus,
  theme,
  onToggleTheme,
  onOpenSaved,
  onNewBrief,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const isDark = theme === 'dark';

  return (
    <header className="theme-header sticky top-0 z-40 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 sm:px-8 py-4">
        <button
          type="button"
          onClick={() => {
            setMenuOpen(false);
            onNewBrief();
          }}
          className="group flex items-center gap-3 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--clay)] cursor-pointer"
          aria-label="BriefReady home"
        >
          <span className="neu-raised-sm flex h-12 w-12 items-center justify-center rounded-2xl p-1.5 transition-transform duration-300 group-hover:scale-105">
            <span className="neu-inset-sm flex h-full w-full items-center justify-center rounded-xl overflow-hidden">
              <img
                src="/logo.png"
                alt="BriefReady logo"
                width="48"
                height="48"
                decoding="async"
                className="theme-logo h-full w-full object-contain scale-110"
              />
            </span>
          </span>
          <span className="font-display text-xl font-extrabold tracking-tight text-[var(--fg)]">
            BriefReady
          </span>
        </button>

        <div className="hidden md:flex items-center gap-4">
          {aiStatus && (
            <span
              className="neu-inset-sm inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium text-[var(--muted)]"
              title={
                aiStatus.aiConfigured
                  ? `Connected to ${aiStatus.model}`
                  : 'Running offline helper until Gemini API key is added'
              }
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{
                  backgroundColor: aiStatus.aiConfigured ? 'var(--teal)' : 'var(--accent)',
                }}
              />
              {aiStatus.aiConfigured ? 'AI Ready' : 'Basic Mode'}
            </span>
          )}

          {hasActiveBrief && (
            <button
              type="button"
              onClick={onNewBrief}
              className="neu-btn inline-flex h-12 items-center gap-2 px-5 text-sm font-semibold cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              New Brief
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            className="neu-btn flex h-12 w-12 items-center justify-center cursor-pointer"
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDark ? (
              <Sun className="h-5 w-5 text-[var(--accent-text)]" />
            ) : (
              <Moon className="h-5 w-5 text-[var(--fg)]" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSaved}
            className="neu-btn inline-flex h-12 items-center gap-2.5 px-5 text-sm font-semibold cursor-pointer"
            aria-label="Open saved briefs"
          >
            <Bookmark className="h-4 w-4 text-[var(--accent-text)]" />
            <span>Saved</span>
            <span className="neu-inset-sm inline-flex h-6 min-w-[24px] items-center justify-center rounded-full px-2 text-xs font-bold text-[var(--fg)]">
              {savedCount}
            </span>
          </button>
        </div>

        <div className="md:hidden flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleTheme}
            className="neu-btn flex h-12 w-12 items-center justify-center cursor-pointer"
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDark ? (
              <Sun className="h-5 w-5 text-[var(--accent-text)]" />
            ) : (
              <Moon className="h-5 w-5 text-[var(--fg)]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="neu-btn flex h-12 w-12 items-center justify-center cursor-pointer"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="md:hidden px-5 pb-5">
          <div className="neu-card rounded-3xl p-4 flex flex-col gap-3">
            {hasActiveBrief && (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onNewBrief();
                }}
                className="neu-btn flex h-12 w-full items-center justify-center gap-2 text-sm font-semibold cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Start New Brief
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenSaved();
              }}
              className="neu-btn flex h-12 w-full items-center justify-center gap-2 text-sm font-semibold cursor-pointer"
            >
              <Bookmark className="h-4 w-4 text-[var(--accent-text)]" />
              Saved Briefs ({savedCount})
            </button>
            {aiStatus && (
              <div className="neu-inset-sm flex items-center justify-center gap-2 rounded-2xl py-2.5 text-xs font-medium text-[var(--muted)]">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{
                    backgroundColor: aiStatus.aiConfigured ? 'var(--teal)' : 'var(--accent)',
                  }}
                />
                {aiStatus.aiConfigured ? 'Gemini AI Connected' : 'Basic Mode (no API key yet)'}
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
