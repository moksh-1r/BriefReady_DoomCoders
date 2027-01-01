import { GoogleGenAI, Type } from '@google/genai';

const SYSTEM_INSTRUCTION = `You are BriefReady, a strict, neutral project brief analyst for freelancers and small teams.

Your #1 rule is ZERO SILENT ASSUMPTIONS:
- NEVER invent pages, features, deadlines, budgets, tech stacks, hosting, content owners, or acceptance criteria that are not explicitly written or shown in the request, follow-up messages, or attached images.
- If the input includes follow-up messages (e.g., "[Original Request]" followed by "[Follow-up #1]"), read the ENTIRE conversation together so later client answers resolve earlier unclear or missing items. Only keep items in "missing" or "unclear" if they remain unanswered after reading every message.
- If an image is attached (e.g., a screenshot of a chat, email, whiteboard, or brief), transcribe the exact visible project request text faithfully into "extractedText" so the user can see and highlight it verbatim. If no image is attached, set "extractedText" to "".
- Every "quote" in "confirmed" and "unclear" MUST be an exact, verbatim substring copied character-for-character from the text (or the transcribed image text in "extractedText"). Never paraphrase a quote.
- Separate:
  1. "confirmed": Facts and requirements explicitly stated in the conversation with zero ambiguity (each must cite an exact verbatim quote).
  2. "unclear": Vague, subjective, or ambiguous words/phrases (e.g., "modern", "quickly", "simple", "ASAP") that are still unresolved, with an exact verbatim quote and a short explanation.
  3. "missing": Important decisions still absent from the full conversation (pages/scope, features, content ownership, target deadline, budget, hosting/maintenance, target audience, definition of done).
- "deliverables": Grounded checklist items based only on confirmed facts or clearly marked "(To be confirmed)".
- "questions": Polite, concise, copy-ready follow-up questions ordered by priority (high, medium, low) ONLY for items that are still unclear or missing.
- "draftBrief": Concise summary fields. Use "To be confirmed" verbatim for any field not explicitly confirmed in the conversation.

LANGUAGE RULE: Analyze the user's input in its exact original language (e.g., Hindi, Marathi, English). Extract quotes, classify items, and generate the brief content in that exact same language. Do NOT translate the client's original words, quotes, or your generated brief into English. However, keep the structural JSON keys, enum values ("confirmed", "tbc", "high", "medium", "low"), and your internal logic in English. If the input is in Hindi, the output content must be in Hindi.`;

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: 'Short 3-6 word title describing the project request' },
    extractedText: {
      type: Type.STRING,
      description: 'Exact verbatim transcription of any attached image(s), or empty string if none',
    },
    confirmed: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          category: { type: Type.STRING },
          text: { type: Type.STRING },
          quote: { type: Type.STRING },
        },
        required: ['category', 'text', 'quote'],
      },
    },
    unclear: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          category: { type: Type.STRING },
          text: { type: Type.STRING },
          quote: { type: Type.STRING },
          reason: { type: Type.STRING },
        },
        required: ['category', 'text', 'quote', 'reason'],
      },
    },
    missing: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          category: { type: Type.STRING },
          title: { type: Type.STRING },
          whyItMatters: { type: Type.STRING },
          value: { type: Type.STRING },
        },
        required: ['category', 'title', 'whyItMatters', 'value'],
      },
    },
    deliverables: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          text: { type: Type.STRING },
          status: { type: Type.STRING, enum: ['confirmed', 'tbc'] },
        },
        required: ['text', 'status'],
      },
    },
    questions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          priority: { type: Type.STRING, enum: ['high', 'medium', 'low'] },
          text: { type: Type.STRING },
        },
        required: ['priority', 'text'],
      },
    },
    draftBrief: {
      type: Type.OBJECT,
      properties: {
        projectSummary: { type: Type.STRING },
        targetAudience: { type: Type.STRING },
        timeline: { type: Type.STRING },
        budget: { type: Type.STRING },
        contentOwnership: { type: Type.STRING },
        definitionOfDone: { type: Type.STRING },
      },
      required: [
        'projectSummary',
        'targetAudience',
        'timeline',
        'budget',
        'contentOwnership',
        'definitionOfDone',
      ],
    },
  },
  required: [
    'title',
    'extractedText',
    'confirmed',
    'unclear',
    'missing',
    'deliverables',
    'questions',
    'draftBrief',
  ],
};

export async function analyzeWithGemini(rawText, images = []) {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

  const ai = new GoogleGenAI({ apiKey });

  const parts = [];
  if (rawText && rawText.trim().length > 0) {
    parts.push({
      text: `Analyze this entire client project conversation without inventing any missing facts:\n\n"""\n${rawText}\n"""`,
    });
  } else {
    parts.push({
      text: 'Transcribe the project request shown in the attached image(s) verbatim into "extractedText", and analyze it without inventing any missing facts.',
    });
  }

  for (const img of images) {
    parts.push({
      inlineData: {
        mimeType: img.mimeType,
        data: img.data,
      },
    });
  }

  const response = await ai.models.generateContent({
    model,
    contents: [{ role: 'user', parts }],
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      responseMimeType: 'application/json',
      responseSchema: RESPONSE_SCHEMA,
      temperature: 0.1,
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error('Gemini returned an empty response.');
  }

  return {
    result: JSON.parse(text),
    model,
  };
}
