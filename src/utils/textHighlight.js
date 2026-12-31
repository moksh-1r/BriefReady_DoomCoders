export function buildHighlightedSegments(rawText, confirmed = [], unclear = []) {
  if (!rawText) return [];

  const spans = [];
  const lower = rawText.toLowerCase();

  const locate = (item, type) => {
    const quote = (item.quote || '').trim();
    if (quote.length < 2) return null;

    if (
      typeof item.start === 'number' &&
      typeof item.end === 'number' &&
      item.start >= 0 &&
      item.end <= rawText.length &&
      rawText.slice(item.start, item.end).toLowerCase() === quote.toLowerCase()
    ) {
      return { start: item.start, end: item.end, id: item.id, type, item };
    }

    const idx = lower.indexOf(quote.toLowerCase());
    if (idx !== -1) {
      return { start: idx, end: idx + quote.length, id: item.id, type, item };
    }
    return null;
  };

  for (const item of confirmed) {
    const s = locate(item, 'confirmed');
    if (s) spans.push(s);
  }
  for (const item of unclear) {
    const s = locate(item, 'unclear');
    if (s) spans.push(s);
  }

  if (spans.length === 0) {
    return [{ text: rawText, type: 'plain', key: 'plain-0' }];
  }

  const points = new Set([0, rawText.length]);
  for (const sp of spans) {
    points.add(sp.start);
    points.add(sp.end);
  }
  const sortedPoints = Array.from(points).sort((a, b) => a - b);

  const segments = [];
  for (let i = 0; i < sortedPoints.length - 1; i++) {
    const start = sortedPoints[i];
    const end = sortedPoints[i + 1];
    if (start >= end) continue;

    const covering = spans.filter((sp) => sp.start <= start && sp.end >= end);
    if (covering.length === 0) {
      segments.push({
        text: rawText.slice(start, end),
        type: 'plain',
        key: `p-${start}-${end}`,
      });
    } else {
      const winner =
        covering.find((sp) => sp.type === 'unclear') ||
        covering[0];
      const prev = segments[segments.length - 1];
      if (
        prev &&
        prev.type === winner.type &&
        prev.type !== 'plain' &&
        (prev.itemId === winner.id || prev.allIds?.includes(winner.id))
      ) {
        prev.text += rawText.slice(start, end);
      } else {
        segments.push({
          text: rawText.slice(start, end),
          type: winner.type,
          itemId: winner.id,
          allIds: covering.map((c) => c.id),
          tooltip: winner.type === 'unclear' ? winner.item.reason : winner.item.text,
          category: winner.item.category,
          key: `h-${start}-${end}-${winner.id}`,
        });
      }
    }
  }

  return segments;
}
