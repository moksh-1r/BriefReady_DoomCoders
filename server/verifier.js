const VAGUE_TERMS = [
  { term: 'modern', reason: 'Subjective aesthetic — clarify visual style, references, or brand guidelines.' },
  { term: 'quickly', reason: 'Undefined timeframe — ask for an exact target launch date or milestone.' },
  { term: 'asap', reason: 'No concrete date — clarify the real deadline and any hard launch events.' },
  { term: 'urgent', reason: 'Subjective priority — confirm exact delivery date and rush expectations.' },
  { term: 'soon', reason: 'Undefined timeframe — replace with a specific calendar date.' },
  { term: 'fast', reason: 'Could mean delivery speed or site performance — clarify which and by what metric.' },
  { term: 'simple', reason: 'Open to interpretation — define exact pages, flows, and excluded features.' },
  { term: 'clean', reason: 'Subjective design term — ask for 2–3 visual examples the client likes.' },
  { term: 'minimal', reason: 'Subjective design term — align on layout density and reference sites.' },
  { term: 'sleek', reason: 'Subjective aesthetic — clarify visual references and brand direction.' },
  { term: 'nice', reason: 'Subjective quality word — ask what success looks like visually.' },
  { term: 'cool', reason: 'Subjective tone — clarify brand voice and design expectations.' },
  { term: 'fresh', reason: 'Subjective style — clarify whether this is a refresh or full redesign.' },
  { term: 'professional', reason: 'Subjective tone — clarify industry conventions and examples.' },
  { term: 'user-friendly', reason: 'Broad usability goal — ask who the target users are and key tasks.' },
  { term: 'affordable', reason: 'No budget figure given — ask for a realistic budget range.' },
  { term: 'cheap', reason: 'Undefined budget — confirm a firm budget ceiling before scoping.' },
  { term: 'reasonable', reason: 'Subjective cost/timeline expectation — ask for concrete numbers.' },
  { term: 'flexible', reason: 'Unclear whether scope, budget, or deadline is flexible — clarify trade-offs.' },
  { term: 'basic', reason: 'Undefined minimum scope — list the exact must-have features.' },
  { term: 'standard', reason: 'Assumes shared norms — explicitly confirm what is included.' },
  { term: 'scalable', reason: 'No traffic or growth target — ask about expected users and future phases.' },
  { term: 'robust', reason: 'Undefined technical requirement — clarify uptime, load, or security needs.' },
  { term: 'etc', reason: 'Open-ended list — ask for the complete, closed list of items.' },
  { term: 'maybe', reason: 'Uncommitted requirement — confirm if this is in scope or a future nice-to-have.' },
  { term: 'tbd', reason: 'Explicitly undecided — needs a decision and owner before kickoff.' },
  { term: 'some', reason: 'Unspecified quantity — confirm the exact count.' },
  { term: 'few', reason: 'Unspecified quantity — confirm the exact count.' },
  { term: 'around', reason: 'Approximate value — confirm exact number or hard limit.' },
  { term: 'whenever', reason: 'No timeline committed — set a target milestone or review date.' },
  { term: 'eventually', reason: 'Deferred requirement — confirm whether this belongs in v1 or later.' },
  { term: 'good', reason: 'Subjective quality bar — define measurable acceptance criteria.' },
  { term: 'great', reason: 'Subjective quality bar — define measurable acceptance criteria.' },
  { term: 'amazing', reason: 'Subjective quality bar — align on reference sites or goals.' },
  { term: 'rough', reason: 'Implies draft scope — confirm what final fidelity is expected.' },
  { term: 'similar to', reason: 'Unclear which aspects to copy — ask which exact features or style matter.' },
];

export function findVerbatimMatch(rawText, quote) {
  if (!rawText || typeof quote !== 'string') return null;
  const cleaned = quote.trim();
  if (cleaned.length < 2) return null;

  let idx = rawText.indexOf(cleaned);
  if (idx !== -1) {
    return {
      text: rawText.slice(idx, idx + cleaned.length),
      start: idx,
      end: idx + cleaned.length,
    };
  }

  const lowerRaw = rawText.toLowerCase();
  const lowerQuote = cleaned.toLowerCase();
  idx = lowerRaw.indexOf(lowerQuote);
  if (idx !== -1) {
    return {
      text: rawText.slice(idx, idx + cleaned.length),
      start: idx,
      end: idx + cleaned.length,
    };
  }

  const escapedTokens = cleaned
    .split(/\s+/)
    .filter(Boolean)
    .map((tok) => tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (escapedTokens.length > 0) {
    const pattern = new RegExp(escapedTokens.join('\\s+'), 'i');
    const match = pattern.exec(rawText);
    if (match) {
      return {
        text: match[0],
        start: match.index,
        end: match.index + match[0].length,
      };
    }
  }

  return null;
}

export function scanVagueTerms(rawText) {
  const hits = [];
  const lower = rawText.toLowerCase();

  for (const entry of VAGUE_TERMS) {
    const escaped = entry.term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}\\b`, 'gi');
    let match;
    while ((match = regex.exec(lower)) !== null) {
      hits.push({
        quote: rawText.slice(match.index, match.index + match[0].length),
        term: entry.term,
        reason: entry.reason,
        start: match.index,
        end: match.index + match[0].length,
      });
    }
  }

  return hits.sort((a, b) => a.start - b.start);
}

export function verifyAnalysis(rawText, rawResult) {
  let seq = 1;
  const nextId = (prefix) => `${prefix}-${Date.now().toString(36)}-${seq++}`;

  const confirmed = [];
  const unclear = [];
  const missing = [];
  const coveredUnclearRanges = [];
  let demotedCount = 0;

  const overlapsExisting = (start, end, ranges) =>
    ranges.some((r) => start < r.end && end > r.start);

  for (const item of rawResult.confirmed || []) {
    const text = (item.text || '').trim();
    if (!text) continue;
    const match = findVerbatimMatch(rawText, item.quote);
    if (match) {
      confirmed.push({
        id: nextId('c'),
        category: item.category || 'Requirement',
        text,
        quote: match.text,
        verified: true,
        start: match.start,
        end: match.end,
      });
    } else {
      demotedCount += 1;
      unclear.push({
        id: nextId('u'),
        category: item.category || 'Requirement',
        text,
        quote: (item.quote || '').trim(),
        reason: 'Quote could not be verified verbatim in the original request — please confirm manually.',
        verified: false,
        demotedFromConfirmed: true,
      });
    }
  }

  for (const item of rawResult.unclear || []) {
    const text = (item.text || '').trim();
    if (!text) continue;
    const match = findVerbatimMatch(rawText, item.quote);
    if (match) {
      unclear.push({
        id: nextId('u'),
        category: item.category || 'Wording',
        text,
        quote: match.text,
        reason: (item.reason || 'Needs clarification before work begins.').trim(),
        verified: true,
        start: match.start,
        end: match.end,
      });
      coveredUnclearRanges.push({ start: match.start, end: match.end });
    } else {
      unclear.push({
        id: nextId('u'),
        category: item.category || 'Wording',
        text,
        quote: (item.quote || '').trim(),
        reason: (item.reason || 'Could not match exact phrase in source — review before confirming.').trim(),
        verified: false,
      });
    }
  }

  const vagueHits = scanVagueTerms(rawText);
  const seenVagueQuotes = new Set();
  for (const hit of vagueHits) {
    const key = hit.quote.toLowerCase();
    if (seenVagueQuotes.has(key)) continue;
    if (overlapsExisting(hit.start, hit.end, coveredUnclearRanges)) continue;
    seenVagueQuotes.add(key);

    unclear.push({
      id: nextId('u'),
      category: 'Vague wording',
      text: `Clarify "${hit.quote}"`,
      quote: hit.quote,
      reason: hit.reason,
      verified: true,
      fromScanner: true,
      start: hit.start,
      end: hit.end,
    });
    coveredUnclearRanges.push({ start: hit.start, end: hit.end });
  }

  const seenMissing = new Set();
  for (const item of rawResult.missing || []) {
    const title = (item.title || item.text || '').trim();
    if (!title) continue;
    const key = title.toLowerCase();
    if (seenMissing.has(key)) continue;
    seenMissing.add(key);
    missing.push({
      id: nextId('m'),
      category: item.category || 'Missing decision',
      title,
      whyItMatters: (item.whyItMatters || item.reason || 'Must be decided before quoting or starting work.').trim(),
      value: (item.value || 'To be confirmed').trim(),
    });
  }

  const deliverables = (rawResult.deliverables || [])
    .map((d) => ({
      id: nextId('d'),
      text: (d.text || '').trim(),
      done: Boolean(d.done),
      status: d.status === 'confirmed' ? 'confirmed' : 'tbc',
    }))
    .filter((d) => d.text);

  const questions = (rawResult.questions || [])
    .map((q) => ({
      id: nextId('q'),
      priority: ['high', 'medium', 'low'].includes(String(q.priority).toLowerCase())
        ? String(q.priority).toLowerCase()
        : 'medium',
      text: (q.text || '').trim(),
    }))
    .filter((q) => q.text);

  const draftBrief = {
    projectSummary: (rawResult.draftBrief?.projectSummary || 'To be confirmed').trim(),
    targetAudience: (rawResult.draftBrief?.targetAudience || 'To be confirmed').trim(),
    timeline: (rawResult.draftBrief?.timeline || 'To be confirmed').trim(),
    budget: (rawResult.draftBrief?.budget || 'To be confirmed').trim(),
    contentOwnership: (rawResult.draftBrief?.contentOwnership || 'To be confirmed').trim(),
    definitionOfDone: (rawResult.draftBrief?.definitionOfDone || 'To be confirmed').trim(),
  };

  return {
    title: (rawResult.title || 'Untitled Project Request').trim(),
    confirmed,
    unclear,
    missing,
    deliverables,
    questions,
    draftBrief,
    stats: {
      confirmedCount: confirmed.length,
      unclearCount: unclear.length,
      missingCount: missing.length,
      demotedCount,
      verifiedQuotesCount:
        confirmed.filter((c) => c.verified).length +
        unclear.filter((u) => u.verified).length,
    },
  };
}
