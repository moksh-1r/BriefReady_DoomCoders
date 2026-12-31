const GENERIC_TITLE_PATTERN =
  /^(client project request|untitled(?: brief| project)?|website brief|online store brief|landing page brief|portfolio website brief|web application brief|mobile application brief|project request)$/i;

const GREETING_LINE_PATTERN =
  /^(hi|hello|hey|dear|good\s+(?:morning|afternoon|evening)|greetings|hope you(?:'|’)?re|thanks|thank you|best|regards|cheers|sincerely)\b/i;

function cleanTitle(value, maxLength = 64) {
  if (typeof value !== 'string') {
    return '';
  }
  const normalized = value
    .replace(/^["'“”‘’]+|["'“”‘’]+$/g, '')
    .replace(/\s+/g, ' ')
    .replace(/[.,;:!?—–-]+$/, '')
    .trim();

  if (!normalized) {
    return '';
  }

  if (normalized.length <= maxLength) {
    return normalized;
  }

  const sliced = normalized.slice(0, maxLength);
  const lastSpace = sliced.lastIndexOf(' ');
  const trimmed = lastSpace >= 20 ? sliced.slice(0, lastSpace) : sliced;
  return trimmed.replace(/[.,;:!?—–-]+$/, '').trim();
}

function formatPdfFilename(filename) {
  const withoutExt = String(filename || '').replace(/\.pdf$/i, '');
  const spaced = withoutExt.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!spaced) {
    return '';
  }
  return cleanTitle(
    spaced.replace(/\b[a-z]/g, (ch) => ch.toUpperCase()),
  );
}

export function extractTitleFromText(rawText) {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    return '';
  }

  const text = rawText.replace(/^\[Original message\]\s*/i, '').trim();
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  for (const line of lines) {
    const subjectMatch = line.match(/^subject\s*:\s*(.+)$/i);
    if (subjectMatch) {
      const candidate = cleanTitle(subjectMatch[1]);
      if (candidate.length >= 3) {
        return candidate;
      }
    }
  }

  for (const line of lines) {
    const pdfMatch = line.match(/^\[PDF:\s*([^\]]+)\]$/i);
    if (pdfMatch) {
      const candidate = formatPdfFilename(pdfMatch[1]);
      if (candidate.length >= 3) {
        return candidate;
      }
    }
  }

  const forMatch = text.match(
    /\b((?:new\s+|custom\s+|marketing\s+|e-?commerce\s+|portfolio\s+)?(?:website|web\s?app|mobile\s+app|landing\s+page|online\s+store|dashboard|portal|redesign)\s+for\s+[A-Z][\w&.'-]*(?:\s+[A-Z][\w&.'-]*){0,3})/,
  );
  if (forMatch) {
    const candidate = cleanTitle(forMatch[1]);
    if (candidate.length >= 6) {
      return candidate.charAt(0).toUpperCase() + candidate.slice(1);
    }
  }

  for (const line of lines) {
    if (
      /^\[.*\]$/.test(line) ||
      /^(from|to|cc|bcc|date|sent)\s*:/i.test(line) ||
      GREETING_LINE_PATTERN.test(line)
    ) {
      continue;
    }
    const words = line.split(/\s+/).slice(0, 8).join(' ');
    const candidate = cleanTitle(words);
    if (candidate.length >= 4) {
      return candidate;
    }
  }

  return '';
}

export function deriveProjectTitle(rawText, fallbackTitle = '', mode = '') {
  const safeFallback = cleanTitle(fallbackTitle);
  const extracted = extractTitleFromText(rawText);

  if (mode === 'gemini' && safeFallback && !GENERIC_TITLE_PATTERN.test(safeFallback)) {
    return safeFallback;
  }

  if (extracted) {
    return extracted;
  }

  return safeFallback || 'Untitled Project';
}
