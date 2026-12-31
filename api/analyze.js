import { z } from 'zod';
import { analyzeWithGemini } from '../server/analyze.js';
import { analyzeLocally } from '../server/fallbackAnalyzer.js';
import { verifyAnalysis } from '../server/verifier.js';

const ImageSchema = z.object({
  mimeType: z.enum(['image/png', 'image/jpeg', 'image/webp', 'image/gif']),
  data: z.string().min(16).max(6_500_000),
  name: z.string().max(160).optional(),
});

const AnalyzeRequestSchema = z
  .object({
    text: z.string().trim().max(40000, 'Text is too long (max 40,000 characters).').optional().default(''),
    images: z.array(ImageSchema).max(4, 'You can attach up to 4 images at once.').optional().default([]),
  })
  .refine((data) => data.text.length >= 3 || data.images.length > 0, {
    message: 'Please paste a message, upload a PDF, or attach an image.',
  });

const isGeminiConfigured = () => {
  const key = (process.env.GEMINI_API_KEY || '').trim();
  return key.length > 0 && !key.startsWith('your_');
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const parsed = AnalyzeRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid request payload.',
    });
  }

  const { text: inputText, images } = parsed.data;

  try {
    let rawResult;
    let mode = 'local';
    let model = 'local-heuristic';
    let notice = null;

    if (isGeminiConfigured()) {
      try {
        const aiResponse = await analyzeWithGemini(inputText, images);
        rawResult = aiResponse.result;
        model = aiResponse.model;
        mode = 'gemini';
      } catch (aiErr) {
        console.error('Gemini API error:', aiErr?.message || 'Unknown error');
        if (inputText.length < 3 && images.length > 0) {
          return res.status(502).json({
            error: 'Could not read the attached image right now. Please try pasting the text or uploading again.',
          });
        }
        rawResult = analyzeLocally(inputText);
        notice = 'Gemini API call failed — fell back to basic local analyzer.';
      }
    } else {
      if (inputText.length < 3 && images.length > 0) {
        return res.status(400).json({
          error: 'Reading images requires a Gemini API key in Vercel Environment Variables.',
        });
      }
      rawResult = analyzeLocally(inputText);
      notice = 'Running basic local analyzer. Add GEMINI_API_KEY in Vercel env vars.';
    }

    const extractedText = (rawResult.extractedText || '').trim();
    const combinedSourceText = extractedText
      ? inputText
        ? `${inputText}\n\n[From image]\n${extractedText}`
        : extractedText
      : inputText;

    const verified = verifyAnalysis(combinedSourceText, rawResult);

    return res.status(200).json({
      ...verified,
      extractedText,
      sourceText: combinedSourceText,
      meta: {
        mode,
        model,
        notice,
        analyzedAt: new Date().toISOString(),
        stateless: true,
      },
    });
  } catch (err) {
    console.error('Analyze handler error:', err?.message || 'Unknown error');
    return res.status(500).json({
      error: 'Unable to analyze this request right now. Please try again.',
    });
  }
}
