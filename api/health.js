export default function handler(_req, res) {
  const key = (process.env.GEMINI_API_KEY || '').trim();
  const aiConfigured = key.length > 0 && !key.startsWith('your_');

  res.status(200).json({
    status: 'ok',
    aiConfigured,
    model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
    stateless: true,
  });
}
