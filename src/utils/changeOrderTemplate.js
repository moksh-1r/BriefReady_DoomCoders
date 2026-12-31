export const ALLOWED_CURRENCIES = ['₹', '$', '€'];

function extractQuote(item) {
  if (typeof item === 'string') {
    return item.trim();
  }
  if (item && typeof item === 'object') {
    const raw = item.quote ?? item.text ?? item.title ?? '';
    return typeof raw === 'string' ? raw.trim() : '';
  }
  return '';
}

function normalizeRate(rate) {
  if (rate === null || rate === undefined) {
    return '';
  }
  const str = String(rate).trim();
  if (!str) {
    return '';
  }
  const numeric = Number(str);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return '';
  }
  return str;
}

export function buildChangeOrderEmail({
  projectTitle = '',
  clientName = '',
  addedItems = [],
  removedItems = [],
  rate = '',
  currency = '₹',
} = {}) {
  const added = (Array.isArray(addedItems) ? addedItems : [])
    .map(extractQuote)
    .filter(Boolean);
  const removed = (Array.isArray(removedItems) ? removedItems : [])
    .map(extractQuote)
    .filter(Boolean);

  if (added.length === 0 && removed.length === 0) {
    return '';
  }

  const trimmedClient = typeof clientName === 'string' ? clientName.trim() : '';
  const trimmedTitle = typeof projectTitle === 'string' ? projectTitle.trim() : '';
  const safeCurrency = ALLOWED_CURRENCIES.includes(currency) ? currency : '₹';
  const safeRate = normalizeRate(rate);
  const costPlaceholder = safeRate
    ? `${safeCurrency}${safeRate} × [hours]`
    : `${safeCurrency}[rate] × [hours]`;

  const greeting = trimmedClient ? `Hi ${trimmedClient},` : 'Hi there,';
  const subject = trimmedTitle
    ? `Subject: Scope Change Request — ${trimmedTitle}`
    : 'Subject: Scope Change Request';
  const projectRef = trimmedTitle ? `"${trimmedTitle}"` : 'our project';

  const lines = [subject, '', greeting, ''];

  if (added.length > 0) {
    const quotedAdded = added.map((quote) => `"${quote}"`).join(', ');
    lines.push(
      `Thanks for the update on ${projectRef}! I wanted to confirm the new scope you mentioned: ${quotedAdded}.`,
    );
  } else {
    lines.push(
      `Thanks for the update on ${projectRef}! I wanted to confirm the scope update from your latest message.`,
    );
  }

  lines.push('', 'What this changes:');

  added.forEach((quote) => {
    lines.push(`- "${quote}": Adds ~[hours] hours / ${costPlaceholder} — please confirm`);
  });

  if (removed.length > 0) {
    removed.forEach((quote) => {
      lines.push(`- "${quote}": Dropped and removed from scope and billing.`);
    });
  }

  lines.push(
    '',
    'Please reply in writing to confirm these changes before work starts. The original brief is unchanged until you reply.',
    '',
    'Best,',
    '[your name]',
  );

  return lines.join('\n');
}
