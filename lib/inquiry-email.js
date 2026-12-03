/**
 * The "New BioGenAI Contact Inquiry" email sent to the team after each
 * contact form submission (see netlify/functions/submission-created.mjs).
 * It replaces Netlify's own notification email, whose layout cannot be
 * changed. Replying to it answers the visitor directly.
 */
import { EMAIL_RE, escapeHtml, interestInEnglish, languageOf } from './confirmation-email.js';

const field = (data, name) => String(data?.[name] ?? '').trim();

/** Build the team email for one submission's fields (Netlify's payload.data). */
export function buildInquiry(data = {}) {
  const code = languageOf(data);
  const email = field(data, 'email');
  const name = [field(data, 'First Name'), field(data, 'Last Name')].filter(Boolean).join(' ');

  const rows = [
    ['Name', name],
    ['Email', email],
    ['Job Title', field(data, 'Job Title')],
    ['Company', field(data, 'Company')],
    ['Area of Interest', interestInEnglish(field(data, 'Interested In'), code)],
    ['Comments', field(data, 'Comments')],
  ];

  const text = ['Inquiry Details', '', ...rows.map(([label, value]) => `${label}: ${value}`)].join('\n');

  const e = escapeHtml;
  const cell = 'padding:6px 12px 6px 0;vertical-align:top';
  const html =
    `<div style="font-family:Arial,Helvetica,sans-serif;font-size:11px;line-height:1.5;color:#1f2937;max-width:640px">` +
    `<h2 style="font-size:12px;margin:0 0 12px">Inquiry Details</h2>` +
    `<table style="border-collapse:collapse">` +
    rows
      .map(([label, value]) => {
        let shown = e(value);
        if (label === 'Email' && EMAIL_RE.test(value)) shown = `<a href="mailto:${e(value)}">${shown}</a>`;
        if (label === 'Comments') shown = shown.replace(/\r?\n/g, '<br>');
        return `<tr><td style="${cell};font-weight:bold;white-space:nowrap">${e(label)}:</td><td style="${cell}">${shown}</td></tr>`;
      })
      .join('') +
    `</table></div>`;

  return {
    subject: 'New BioGenAI Contact Inquiry',
    text,
    html,
    // Reply goes to the visitor, but only if the address is well formed.
    replyTo: email.length <= 254 && EMAIL_RE.test(email) ? { name, address: email } : undefined,
  };
}
