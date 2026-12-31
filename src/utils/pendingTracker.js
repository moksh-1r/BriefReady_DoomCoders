const MS_PER_DAY = 86400000;
const OVERDUE_DAYS_THRESHOLD = 7;

function parseTimestamp(brief) {
  const raw = brief?.updatedAt ?? brief?.lastModified;
  if (raw === null || raw === undefined || raw === '') {
    return null;
  }
  const time = typeof raw === 'number' ? raw : new Date(raw).getTime();
  return Number.isFinite(time) ? time : null;
}

export function getPending(brief, now = Date.now()) {
  const unclearCount = Array.isArray(brief?.unclear) ? brief.unclear.length : 0;
  const missingCount = Array.isArray(brief?.missing) ? brief.missing.length : 0;
  const count = unclearCount + missingCount;

  const parsedTs = parseTimestamp(brief);
  const rawDays =
    parsedTs !== null && Number.isFinite(now)
      ? Math.floor((now - parsedTs) / MS_PER_DAY)
      : 0;
  const daysSilent = Number.isFinite(rawDays) && rawDays > 0 ? rawDays : 0;

  let statusWord = 'All clear';
  let tone = 'green';

  if (count > 0 && daysSilent >= OVERDUE_DAYS_THRESHOLD) {
    statusWord = 'Overdue';
    tone = 'red';
  } else if (count > 0) {
    statusWord = 'Pending';
    tone = 'amber';
  }

  return { count, daysSilent, statusWord, tone };
}

export function sortByPending(briefs = [], now = Date.now()) {
  if (!Array.isArray(briefs)) {
    return [];
  }
  return [...briefs].sort((a, b) => {
    const pa = getPending(a, now);
    const pb = getPending(b, now);
    if (pb.count !== pa.count) {
      return pb.count - pa.count;
    }
    return pb.daysSilent - pa.daysSilent;
  });
}
