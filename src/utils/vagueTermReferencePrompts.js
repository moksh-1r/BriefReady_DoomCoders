const STYLE_PROMPT =
  'Please share links to 2 websites you love and 1 website you hate so we can match your exact visual style.';
const TIMELINE_PROMPT =
  "Could you provide a specific target date or deadline (e.g., 'by October 15th') instead of a general timeframe?";
const BRAND_PROMPT =
  'Please attach 1-2 examples of brand guidelines, color palettes, or existing corporate materials you want us to align with.';
const RESPONSIVE_PROMPT =
  'Do you have specific mobile devices or screen sizes you want us to prioritize during testing?';

export const VAGUE_TERM_REFERENCE_PROMPTS = {
  modern: STYLE_PROMPT,
  clean: STYLE_PROMPT,
  simple: STYLE_PROMPT,
  asap: TIMELINE_PROMPT,
  quickly: TIMELINE_PROMPT,
  fast: TIMELINE_PROMPT,
  professional: BRAND_PROMPT,
  corporate: BRAND_PROMPT,
  responsive: RESPONSIVE_PROMPT,
  'mobile-friendly': RESPONSIVE_PROMPT,
};

const PROMPT_CATEGORIES = {
  style: ['modern', 'clean', 'simple', 'professional', 'corporate'],
  timeline: ['asap', 'quickly', 'fast'],
  responsive: ['responsive', 'mobile-friendly'],
};

const ALL_DICTIONARY_PROMPTS = new Set(Object.values(VAGUE_TERM_REFERENCE_PROMPTS));
const DICTIONARY_TERMS = Object.keys(VAGUE_TERM_REFERENCE_PROMPTS);

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function getReferencePromptForTerm(term) {
  if (typeof term !== 'string') {
    return null;
  }
  const normalized = term.trim().toLowerCase();
  if (!normalized) {
    return null;
  }
  return VAGUE_TERM_REFERENCE_PROMPTS[normalized] || null;
}

function findTermInText(text) {
  if (typeof text !== 'string' || !text.trim()) {
    return null;
  }
  for (const term of DICTIONARY_TERMS) {
    const pattern = new RegExp(`\\b${escapeRegex(term)}\\b`, 'i');
    if (pattern.test(text)) {
      return term;
    }
  }
  return null;
}

function collectUnclearTerms(unclearItems) {
  if (!Array.isArray(unclearItems) || unclearItems.length === 0) {
    return [];
  }
  const found = [];
  const seen = new Set();

  for (const item of unclearItems) {
    const raw = typeof item === 'string' ? item : item?.quote || item?.text || '';
    const directKey = String(raw).trim().toLowerCase();
    const matched = VAGUE_TERM_REFERENCE_PROMPTS[directKey]
      ? directKey
      : findTermInText(raw);

    if (matched && !seen.has(matched)) {
      seen.add(matched);
      found.push(matched);
    }
  }

  return found;
}

function findUnclearTermForQuestion(questionText, unclearTerms) {
  if (typeof questionText !== 'string' || unclearTerms.length === 0) {
    return null;
  }

  if (/(brand|corporate|professional|guidelines|color palette)/i.test(questionText)) {
    const brandTerm = unclearTerms.find((t) => t === 'professional' || t === 'corporate');
    if (brandTerm) return brandTerm;
  }

  if (/(reference examples.*style|style you have in mind|visual style|look and feel)/i.test(questionText)) {
    const styleTerm = unclearTerms.find((t) => PROMPT_CATEGORIES.style.includes(t));
    if (styleTerm) return styleTerm;
  }

  if (/(target launch date|fixed event|deadline|timeframe|timeline)/i.test(questionText)) {
    const timelineTerm = unclearTerms.find((t) => PROMPT_CATEGORIES.timeline.includes(t));
    if (timelineTerm) return timelineTerm;
  }

  if (/(mobile|responsive|screen size|device)/i.test(questionText)) {
    const respTerm = unclearTerms.find((t) => PROMPT_CATEGORIES.responsive.includes(t));
    if (respTerm) return respTerm;
  }

  return null;
}

export function resolveQuestionReference(question, unclearItems = []) {
  const originalText = typeof question?.text === 'string' ? question.text : '';

  if (ALL_DICTIONARY_PROMPTS.has(originalText.trim())) {
    return {
      text: originalText,
      referenceTerm: question?.vagueTerm || null,
      hasReferencePrompt: true,
    };
  }

  if (question?.customEdited) {
    return {
      text: originalText,
      referenceTerm: null,
      hasReferencePrompt: false,
    };
  }

  const explicitTerm = question?.vagueTerm ?? question?.term;
  const explicitPrompt = getReferencePromptForTerm(explicitTerm);
  if (explicitPrompt) {
    return {
      text: explicitPrompt,
      referenceTerm: String(explicitTerm).trim().toLowerCase(),
      hasReferencePrompt: true,
    };
  }

  const inlineTerm = findTermInText(originalText);
  if (inlineTerm) {
    return {
      text: VAGUE_TERM_REFERENCE_PROMPTS[inlineTerm],
      referenceTerm: inlineTerm,
      hasReferencePrompt: true,
    };
  }

  const unclearTerms = collectUnclearTerms(unclearItems);
  const contextualTerm = findUnclearTermForQuestion(originalText, unclearTerms);
  if (contextualTerm) {
    return {
      text: VAGUE_TERM_REFERENCE_PROMPTS[contextualTerm],
      referenceTerm: contextualTerm,
      hasReferencePrompt: true,
    };
  }

  return {
    text: originalText,
    referenceTerm: null,
    hasReferencePrompt: false,
  };
}

export function enrichQuestionsWithReferencePrompts(questions = [], unclearItems = []) {
  if (!Array.isArray(questions) || questions.length === 0) {
    return [];
  }

  return questions.map((question) => {
    const resolved = resolveQuestionReference(question, unclearItems);
    return {
      ...question,
      displayText: resolved.text,
      referenceTerm: resolved.referenceTerm,
      hasReferencePrompt: resolved.hasReferencePrompt,
    };
  });
}
