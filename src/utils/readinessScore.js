export function calculateReadiness(confirmedCount = 0, unclearCount = 0, missingCount = 0) {
  const confirmed = Math.max(0, Number(confirmedCount) || 0);
  const unclear = Math.max(0, Number(unclearCount) || 0);
  const missing = Math.max(0, Number(missingCount) || 0);
  const total = confirmed + unclear + missing;

  if (total === 0) {
    return null;
  }

  const score = Math.round((confirmed / total) * 100);

  if (score < 50) {
    return {
      score,
      total,
      band: 'low',
      status: 'Needs clarification',
    };
  }

  if (score < 80) {
    return {
      score,
      total,
      band: 'medium',
      status: 'Almost ready',
    };
  }

  return {
    score,
    total,
    band: 'high',
    status: 'Ready to send',
  };
}
