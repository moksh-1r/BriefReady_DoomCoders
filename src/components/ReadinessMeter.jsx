import React from 'react';
import { calculateReadiness } from '../utils/readinessScore.js';

const BAND_STYLES = {
  low: {
    bar: 'bg-red-400 shadow-[0_0_10px_rgba(248,113,113,0.45)]',
    statusText: 'text-[var(--hl-red-text)]',
  },
  medium: {
    bar: 'bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.45)]',
    statusText: 'text-[var(--hl-yellow-text)]',
  },
  high: {
    bar: 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.45)]',
    statusText: 'text-[var(--hl-green-text)]',
  },
};

export function ReadinessMeter({ confirmedCount = 0, unclearCount = 0, missingCount = 0 }) {
  const result = calculateReadiness(confirmedCount, unclearCount, missingCount);

  if (!result) {
    return null;
  }

  const { score, band, status } = result;
  const styles = BAND_STYLES[band];

  return (
    <div className="mb-6 rounded-2xl bg-[var(--clay)] px-4 py-3 shadow-[var(--neu-in-sm)]">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
        <span className="font-semibold text-[var(--fg)]">
          Brief Readiness: {score}%
        </span>
        <span className={`font-semibold ${styles.statusText}`}>
          {status}
        </span>
      </div>

      <div
        role="progressbar"
        aria-valuenow={score}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Brief Readiness: ${score}%, ${status}`}
        className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800 shadow-inner"
      >
        <div
          className={`h-full rounded-full transition-all duration-300 ease-out ${styles.bar}`}
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  );
}
