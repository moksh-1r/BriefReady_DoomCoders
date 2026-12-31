import { scanVagueTerms } from './verifier.js';

const DELIVERABLE_PATTERNS = [
  { regex: /\b(e-?commerce store|online store|web shop|shopify store)\b/i, category: 'Deliverable', label: 'Online store' },
  { regex: /\b(landing page|marketing page)\b/i, category: 'Deliverable', label: 'Landing page' },
  { regex: /\b(portfolio site|portfolio website|portfolio)\b/i, category: 'Deliverable', label: 'Portfolio website' },
  { regex: /\b(web ?app|application|dashboard|portal)\b/i, category: 'Deliverable', label: 'Web application' },
  { regex: /\b(mobile app|ios app|android app)\b/i, category: 'Deliverable', label: 'Mobile application' },
  { regex: /\b(website|site|webpage)\b/i, category: 'Deliverable', label: 'Website' },
  { regex: /\b(contact form|inquiry form|booking form|lead form)\b/i, category: 'Feature', label: 'Form feature' },
  { regex: /\b(logo|brand identity|branding)\b/i, category: 'Deliverable', label: 'Branding asset' },
  { regex: /\b(blog|news section)\b/i, category: 'Feature', label: 'Blog section' },
  { regex: /\b(login|auth|authentication|accounts?)\b/i, category: 'Feature', label: 'User authentication' },
  { regex: /\b(payments?|checkout|stripe|billing)\b/i, category: 'Feature', label: 'Payment flow' },
  { regex: /\b(menu|catalog|gallery|pricing table)\b/i, category: 'Content', label: 'Showcase section' },
  { regex: /\b(seo|analytics)\b/i, category: 'Feature', label: 'SEO / analytics' },
  { regex: /\b(cms|admin panel)\b/i, category: 'Feature', label: 'Content management' },
  { regex: /\b(redesign|revamp|refresh)\b/i, category: 'Scope', label: 'Redesign scope' },
];

const DEADLINE_PATTERN = /\b(by\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|next\s+\w+|end\s+of\s+\w+|\d{1,2}\s+\w+|\w+\s+\d{1,2}|\d{4}-\d{2}-\d{2})|in\s+\d+\s+(?:days?|weeks?|months?))\b/i;
const PAGE_COUNT_PATTERN = /\b(\d+\s*(?:-\s*\d+\s*)?pages?)\b/i;
const BUDGET_PATTERN = /(\$\s?\d[\d,.]*(?:\s?[kK])?|₹\s?\d[\d,.]*(?:\s?[kKlL])?|€\s?\d[\d,.]*(?:\s?[kK])?|budget\s+(?:of|is|:)?\s*(?:[$₹€]\s?)?\d[\d,.]*(?:\s?[kKlL])?)/i;
const CONTENT_OWNER_PATTERN = /\b((?:we|i|client)\s+(?:will|can)\s+(?:provide|send|supply|share)\s+(?:the\s+)?(?:copy|text|content|images?|photos?|assets?|logo))\b/i;
const AUDIENCE_PATTERN = /\b(for\s+(?:our|a|an|the)\s+[a-z][a-z\s]{2,28}(?:bakery|agency|shop|store|startup|team|clients?|customers?|students?|restaurant|clinic|studio|company|business))\b/i;

export function analyzeLocally(rawText) {
  const confirmed = [];
  const seenQuotes = new Set();

  const pushConfirmed = (category, text, quote) => {
    const clean = quote.trim();
    const key = clean.toLowerCase();
    if (!clean || seenQuotes.has(key)) return;
    seenQuotes.add(key);
    confirmed.push({ category, text, quote: clean });
  };

  for (const pat of DELIVERABLE_PATTERNS) {
    const m = rawText.match(pat.regex);
    if (m) {
      pushConfirmed(pat.category, `${pat.label}: "${m[0]}"`, m[0]);
    }
  }

  const pageMatch = rawText.match(PAGE_COUNT_PATTERN);
  if (pageMatch) {
    pushConfirmed('Scope', `Explicit page count: ${pageMatch[0]}`, pageMatch[0]);
  }

  const deadlineMatch = rawText.match(DEADLINE_PATTERN);
  if (deadlineMatch) {
    pushConfirmed('Timeline', `Stated deadline: ${deadlineMatch[0]}`, deadlineMatch[0]);
  }

  const budgetMatch = rawText.match(BUDGET_PATTERN);
  if (budgetMatch && !/tbd|unknown|not sure|later/i.test(budgetMatch[0])) {
    pushConfirmed('Budget', `Mentioned budget: ${budgetMatch[0]}`, budgetMatch[0]);
  }

  const contentMatch = rawText.match(CONTENT_OWNER_PATTERN);
  if (contentMatch) {
    pushConfirmed('Content', `Content ownership mentioned: ${contentMatch[0]}`, contentMatch[0]);
  }

  const audienceMatch = rawText.match(AUDIENCE_PATTERN);
  if (audienceMatch) {
    pushConfirmed('Audience', `Context / audience: ${audienceMatch[0]}`, audienceMatch[0]);
  }

  const vagueHits = scanVagueTerms(rawText);
  const unclear = [];
  const seenVague = new Set();
  for (const hit of vagueHits) {
    const key = hit.quote.toLowerCase();
    if (seenVague.has(key)) continue;
    seenVague.add(key);
    unclear.push({
      category: 'Vague wording',
      text: `Clarify "${hit.quote}"`,
      quote: hit.quote,
      reason: hit.reason,
    });
  }

  const tbdMatch = rawText.match(/\b(budget\s+tbd|tbd|to be decided|not sure yet)\b/i);
  if (tbdMatch && !seenVague.has(tbdMatch[0].toLowerCase())) {
    const phrase = tbdMatch[0];
    if (/^budget\s+tbd$/i.test(phrase)) {
      const idx = unclear.findIndex((u) => u.quote.toLowerCase() === 'tbd');
      if (idx !== -1) unclear.splice(idx, 1);
    }
    unclear.push({
      category: 'Undecided',
      text: `Open item: "${phrase}"`,
      quote: phrase,
      reason: 'Explicitly marked unresolved — agree on a number or owner before starting.',
    });
  }

  const missing = [];
  if (!pageMatch) {
    missing.push({
      category: 'Scope',
      title: 'Page count & structure',
      whyItMatters: 'Determines design effort, navigation, and total delivery time.',
      value: 'To be confirmed',
    });
  }
  if (!/\b(form|checkout|login|booking|cms|blog|search|filter|api|integration|feature)\b/i.test(rawText)) {
    missing.push({
      category: 'Features',
      title: 'Required features & functionality',
      whyItMatters: 'Separates a simple static build from interactive or dynamic work.',
      value: 'To be confirmed',
    });
  }
  if (!contentMatch) {
    missing.push({
      category: 'Content',
      title: 'Content ownership (copy & images)',
      whyItMatters: 'Clarifies who writes copy, supplies photos, and when assets arrive.',
      value: 'To be confirmed',
    });
  }
  if (!deadlineMatch) {
    missing.push({
      category: 'Timeline',
      title: 'Target deadline & milestones',
      whyItMatters: 'Replaces vague urgency with an agreed launch date and review windows.',
      value: 'To be confirmed',
    });
  }
  if (!budgetMatch || /tbd/i.test(budgetMatch[0])) {
    missing.push({
      category: 'Budget',
      title: 'Budget range & payment terms',
      whyItMatters: 'Helps match proposed scope and features to realistic investment.',
      value: 'To be confirmed',
    });
  }
  if (!/\b(hosting|domain|deploy|vercel|netlify|wordpress|webflow|shopify|cms)\b/i.test(rawText)) {
    missing.push({
      category: 'Tech & Hosting',
      title: 'Domain, hosting & handoff setup',
      whyItMatters: 'Prevents last-minute surprises about who owns or pays for hosting.',
      value: 'To be confirmed',
    });
  }
  if (!/\b(done|acceptance|sign[- ]?off|approval|revision|review)\b/i.test(rawText)) {
    missing.push({
      category: 'Definition of Done',
      title: 'Acceptance criteria & revision rounds',
      whyItMatters: 'Defines exactly what completes the project and avoids unpaid rework.',
      value: 'To be confirmed',
    });
  }

  const deliverables = confirmed
    .filter((c) => c.category === 'Deliverable' || c.category === 'Feature')
    .map((c) => ({
      text: `${c.text} (exact scope to be confirmed)`,
      status: 'tbc',
    }));

  if (deliverables.length === 0) {
    deliverables.push({
      text: 'Primary project deliverable — To be confirmed',
      status: 'tbc',
    });
  }

  const questions = [];
  if (!pageMatch) {
    questions.push({
      priority: 'high',
      text: 'How many pages or screens are needed, and what should each one include?',
    });
  }
  if (unclear.some((u) => /quickly|asap|urgent|soon|fast/i.test(u.quote)) || !deadlineMatch) {
    questions.push({
      priority: 'high',
      text: 'What is your exact target launch date, and is it tied to a fixed event?',
    });
  }
  if (!contentMatch) {
    questions.push({
      priority: 'high',
      text: 'Will you provide the final text, images, and logo, or should we include copywriting/assets in the scope?',
    });
  }
  if (unclear.some((u) => /modern|clean|minimal|sleek|nice|professional/i.test(u.quote))) {
    questions.push({
      priority: 'medium',
      text: 'Could you share 2–3 reference examples that match the style you have in mind?',
    });
  }
  if (!budgetMatch || /tbd/i.test(budgetMatch[0])) {
    questions.push({
      priority: 'medium',
      text: 'Do you have a target budget range so we can propose the right scope?',
    });
  }
  questions.push({
    priority: 'medium',
    text: 'What must be true for you to consider this project complete (and how many revision rounds should we include)?',
  });
  if (!/\b(hosting|domain|deploy|wordpress|webflow|shopify)\b/i.test(rawText)) {
    questions.push({
      priority: 'low',
      text: 'Do you already have a domain, hosting account, or preferred platform?',
    });
  }

  const firstDeliverable = confirmed.find((c) => c.category === 'Deliverable');
  const title = firstDeliverable
    ? `${firstDeliverable.quote.charAt(0).toUpperCase()}${firstDeliverable.quote.slice(1)} Brief`
    : 'Client Project Request';

  return {
    title,
    confirmed,
    unclear,
    missing,
    deliverables,
    questions,
    draftBrief: {
      projectSummary: firstDeliverable
        ? `Client requested: "${firstDeliverable.quote}" (additional details to be confirmed)`
        : 'To be confirmed',
      targetAudience: audienceMatch ? audienceMatch[0] : 'To be confirmed',
      timeline: deadlineMatch ? deadlineMatch[0] : 'To be confirmed',
      budget:
        budgetMatch && !/tbd/i.test(budgetMatch[0]) ? budgetMatch[0] : 'To be confirmed',
      contentOwnership: contentMatch ? contentMatch[0] : 'To be confirmed',
      definitionOfDone: 'To be confirmed',
    },
  };
}
