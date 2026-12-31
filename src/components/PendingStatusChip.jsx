import React from 'react';
import { getPending } from '../utils/pendingTracker.js';

const TONE_STYLES = {
  green: {
    dot: 'bg-emerald-400',
    chip: 'bg-[var(--hl-green-bg)] text-[var(--hl-green-text)]',
  },
  amber: {
    dot: 'bg-amber-400',
    chip: 'bg-[var(--hl-yellow-bg)] text-[var(--hl-yellow-text)]',
  },
  red: {
    dot: 'bg-red-400',
    chip: 'bg-[var(--hl-red-bg)] text-[var(--hl-red-text)]',
  },
};

export function PendingStatusChip({ brief }) {
  if (!brief) {
    return null;
  }

  const { count, daysSilent, statusWord, tone } = getPending(brief);
  const styles = TONE_STYLES[tone] || TONE_STYLES.green;

  const cappedCount = count >= 100 ? '99+' : String(count);
  const dayWord = daysSilent === 1 ? 'day' : 'days';
  const itemWord = count === 1 ? 'item' : 'items';

  let displayText = 'All clear';
  let ariaLabel = 'All clear, all details are confirmed';

  if (count > 0 && statusWord === 'Overdue') {
    displayText = `Overdue \u2022 ${daysSilent} ${dayWord}`;
    ariaLabel = `${count} ${itemWord} awaiting client reply, overdue by ${daysSilent} ${dayWord}`;
  } else if (count > 0) {
    displayText =
      daysSilent > 0
        ? `${cappedCount} pending \u2022 ${daysSilent} ${dayWord}`
        : `${cappedCount} pending`;
    ariaLabel =
      daysSilent > 0
        ? `${count} ${itemWord} awaiting client reply, silent for ${daysSilent} ${dayWord}`
        : `${count} ${itemWord} awaiting client reply`;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={ariaLabel}
      className={`mt-2.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold leading-none ${styles.chip}`}
    >
      <span className={`h-2 w-2 shrink-0 rounded-full ${styles.dot}`} aria-hidden="true" />
      <span>{displayText}</span>
    </div>
  );
}
