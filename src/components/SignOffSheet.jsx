import React from 'react';
import { createPortal } from 'react-dom';
import { calculateReadiness } from '../utils/readinessScore.js';
import './SignOffSheet.css';

function buildAuditRows(diff) {
  const rows = [];
  const added = Array.isArray(diff?.added) ? diff.added : [];
  const removed = Array.isArray(diff?.removed) ? diff.removed : [];
  const contradictions = Array.isArray(diff?.contradictions) ? diff.contradictions : [];

  added.forEach((card, idx) => {
    rows.push({
      key: card.id || `added-${idx}`,
      item: 'Added',
      original: '— (Not in v1)',
      updated: card.text || '—',
      quote: card.quote ? `“${card.quote}”` : '—',
    });
  });

  removed.forEach((card, idx) => {
    rows.push({
      key: card.id || `removed-${idx}`,
      item: 'Removed',
      original: card.text || '—',
      updated: 'Removed from scope',
      quote: card.quote ? `“${card.quote}”` : '—',
    });
  });

  if (contradictions.length > 0) {
    contradictions.forEach((card, idx) => {
      rows.push({
        key: card.id || `contradiction-${idx}`,
        item: 'Contradiction',
        original: card.original || '—',
        updated: card.updated || card.text || '—',
        quote: card.quote ? `“${card.quote}”` : '—',
      });
    });
  }

  return rows;
}

export function SignOffSheet({ brief, diff }) {
  if (!brief) {
    return null;
  }

  const confirmed = Array.isArray(brief.confirmed) ? brief.confirmed : [];
  const unclear = Array.isArray(brief.unclear) ? brief.unclear : [];
  const missing = Array.isArray(brief.missing) ? brief.missing : [];

  const liveReadiness = calculateReadiness(confirmed.length, unclear.length, missing.length);
  const formattedDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const timeline = typeof brief.draftBrief?.timeline === 'string'
    ? brief.draftBrief.timeline.trim()
    : '';
  const budget = typeof brief.draftBrief?.budget === 'string'
    ? brief.draftBrief.budget.trim()
    : '';
  const hasTimelineOrBudget = Boolean(timeline || budget);

  const auditRows = buildAuditRows(diff);

  const sheet = (
    <div id="signoff-sheet" className="hidden print:block">
      <div className="signoff-page-1">
        <header className="signoff-header">
          <div>
            <h1 className="signoff-title">{brief.title || 'Untitled Project'}</h1>
            <p className="signoff-date">Date: {formattedDate}</p>
          </div>

          <div className="signoff-readiness-box">
            <div className="signoff-readiness-locked">Brief Readiness: 100%</div>
            {liveReadiness && (
              <div className="signoff-readiness-live">
                Live score: {liveReadiness.score}% — {liveReadiness.status}
              </div>
            )}
          </div>
        </header>

        <section className="signoff-section">
          <h2 className="signoff-heading">Final Approved Deliverables</h2>
          {confirmed.length === 0 ? (
            <p className="signoff-empty">No confirmed deliverables recorded yet.</p>
          ) : (
            <ul className="signoff-checklist">
              {confirmed.map((item, idx) => (
                <li key={item.id || `c-${idx}`} className="signoff-checklist-row">
                  <span className="signoff-checkbox" aria-hidden="true" />
                  <span className="signoff-item-text">
                    {item.text || item.quote || 'Confirmed item'}
                    {item.quote && item.text && item.quote !== item.text
                      ? ` — “${item.quote}”`
                      : ''}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {hasTimelineOrBudget && (
          <section className="signoff-section">
            <h2 className="signoff-heading">Updated Timeline &amp; Budget</h2>
            <ul className="signoff-meta-list">
              {timeline && (
                <li className="signoff-meta-item">
                  <strong>Timeline:</strong> {timeline}
                </li>
              )}
              {budget && (
                <li className="signoff-meta-item">
                  <strong>Budget:</strong> {budget}
                </li>
              )}
            </ul>
          </section>
        )}
      </div>

      <div className="signoff-page-2">
        <header className="signoff-header">
          <div>
            <h1 className="signoff-title">Scope Change Audit Trail</h1>
            <p className="signoff-date">
              {brief.title || 'Untitled Project'} — {formattedDate}
            </p>
          </div>
        </header>

        <table className="signoff-audit-table">
          <thead>
            <tr>
              <th className="signoff-col-item">Item</th>
              <th className="signoff-col-v1">Original (v1)</th>
              <th className="signoff-col-v2">Updated (v2)</th>
              <th className="signoff-col-quote">Client Verbatim Quote</th>
            </tr>
          </thead>
          <tbody>
            {auditRows.length === 0 ? (
              <tr>
                <td colSpan={4}>No scope changes recorded.</td>
              </tr>
            ) : (
              auditRows.map((row) => (
                <tr key={row.key}>
                  <td>
                    <strong>{row.item}</strong>
                  </td>
                  <td>{row.original}</td>
                  <td>{row.updated}</td>
                  <td>{row.quote}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <div className="signoff-approval-box">
          <h2 className="signoff-approval-title">Client Approval &amp; Sign-Off</h2>
          <div className="signoff-signature-row">
            <span className="signoff-signature-label">Client Name:</span>
            <span className="signoff-signature-line" />
          </div>
          <div className="signoff-signature-row">
            <span className="signoff-signature-label">Signature:</span>
            <span className="signoff-signature-line" />
          </div>
          <div className="signoff-signature-row">
            <span className="signoff-signature-label">Date:</span>
            <span className="signoff-signature-line" />
          </div>
        </div>

        <footer className="signoff-disclaimer">
          Generated locally by BriefReady. No server data retained.
        </footer>
      </div>
    </div>
  );

  if (typeof document === 'undefined') {
    return null;
  }

  return createPortal(sheet, document.body);
}
