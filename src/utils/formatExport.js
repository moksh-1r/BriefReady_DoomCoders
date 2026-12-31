export function formatQuestionsForCopy(brief) {
  const lines = [
    `Hi! Thanks for sharing the request for "${brief.title}".`,
    'Before we lock scope and start, could you clarify a few quick details?',
    '',
  ];

  (brief.questions || []).forEach((q, idx) => {
    const tag = q.priority === 'high' ? '[High]' : q.priority === 'low' ? '[Low]' : '[Medium]';
    lines.push(`${idx + 1}. ${tag} ${q.text}`);
  });

  lines.push('', 'Once confirmed, I will send over the finalized brief and timeline.');
  return lines.join('\n');
}

export function formatFullBriefForCopy(brief) {
  const b = brief.draftBrief || {};
  const lines = [
    `# ${brief.title}`,
    '',
    '## Original Request',
    `> ${(brief.rawText || '').replace(/\n/g, '\n> ')}`,
    '',
    '## Draft Brief',
    `- **Summary:** ${b.projectSummary || 'To be confirmed'}`,
    `- **Target Audience:** ${b.targetAudience || 'To be confirmed'}`,
    `- **Timeline:** ${b.timeline || 'To be confirmed'}`,
    `- **Budget:** ${b.budget || 'To be confirmed'}`,
    `- **Content Ownership:** ${b.contentOwnership || 'To be confirmed'}`,
    `- **Definition of Done:** ${b.definitionOfDone || 'To be confirmed'}`,
    '',
    '## Confirmed Requirements',
  ];

  if (brief.confirmed?.length) {
    brief.confirmed.forEach((c) => {
      lines.push(`- ${c.text}${c.quote ? ` — "${c.quote}"` : ''}`);
    });
  } else {
    lines.push('- None confirmed yet');
  }

  lines.push('', '## Unclear Wording');
  if (brief.unclear?.length) {
    brief.unclear.forEach((u) => {
      lines.push(`- ${u.text}${u.quote ? ` — "${u.quote}"` : ''}${u.reason ? ` (${u.reason})` : ''}`);
    });
  } else {
    lines.push('- None flagged');
  }

  lines.push('', '## Missing Decisions');
  if (brief.missing?.length) {
    brief.missing.forEach((m) => {
      lines.push(`- ${m.title}: ${m.value || 'To be confirmed'}`);
    });
  } else {
    lines.push('- None missing');
  }

  lines.push('', '## Deliverables Checklist');
  if (brief.deliverables?.length) {
    brief.deliverables.forEach((d) => {
      lines.push(`- [${d.done ? 'x' : ' '}] ${d.text}`);
    });
  } else {
    lines.push('- [ ] To be confirmed');
  }

  lines.push('', '## Questions for the Client');
  if (brief.questions?.length) {
    brief.questions.forEach((q, idx) => {
      lines.push(`${idx + 1}. (${q.priority.toUpperCase()}) ${q.text}`);
    });
  } else {
    lines.push('- No open questions');
  }

  return lines.join('\n');
}

export const SAMPLE_REQUESTS = [
  {
    label: 'Vague website',
    text: 'Build a modern website quickly',
  },
  {
    label: 'Bakery chat message',
    text: 'Hi! Can you build a modern website quickly with a contact form for our bakery? Budget TBD. Need it ASAP and make it clean and simple.',
  },
  {
    label: 'Agency landing page',
    text: 'We need a 4-page website redesign for our startup by May 15 with a contact form and pricing table. We will provide the copy and images. Make it sleek, fast, and scalable—budget around $3,000, maybe add a blog later.',
  },
];
