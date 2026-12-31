import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import { analyzeWithGemini } from './analyze.js';
import { analyzeLocally } from './fallbackAnalyzer.js';
import { verifyAnalysis } from './verifier.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT) || 3001;
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || 'http://localhost:5173';

const isGeminiConfigured = () => {
  const key = (process.env.GEMINI_API_KEY || '').trim();
  return key.length > 0 && !key.startsWith('your_');
};

app.use(helmet({ contentSecurityPolicy: false }));

app.use(
  cors({
    origin: [ALLOWED_ORIGIN, 'http://127.0.0.1:5173', 'http://localhost:4173'],
    methods: ['GET', 'POST'],
  }),
);

app.use(express.json({ limit: '8mb' }));

const analyzeLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please wait a moment and try again.' },
});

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

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    aiConfigured: isGeminiConfigured(),
    model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
    stateless: true,
  });
});

app.post('/api/analyze', analyzeLimiter, async (req, res) => {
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
          error: 'Reading images requires a Gemini API key. Add GEMINI_API_KEY to .env or paste the text directly.',
        });
      }
      rawResult = analyzeLocally(inputText);
      notice = 'Running basic local analyzer. Add GEMINI_API_KEY to .env to enable Gemini AI.';
    }

    const extractedText = (rawResult.extractedText || '').trim();
    const combinedSourceText = extractedText
      ? inputText
        ? `${inputText}\n\n[From image]\n${extractedText}`
        : extractedText
      : inputText;

    const verified = verifyAnalysis(combinedSourceText, rawResult);

    return res.json({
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
    console.error('Analyze route error:', err?.message || 'Unknown error');
    return res.status(500).json({
      error: 'Unable to analyze this request right now. Please try again.',
    });
  }
});

if (process.env.NODE_ENV === 'production') {
  const distDir = path.resolve(__dirname, '../dist');
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(
    `BriefReady stateless API listening on http://localhost:${PORT} (Gemini: ${
      isGeminiConfigured() ? 'enabled' : 'local fallback'
    })`,
  );
});
