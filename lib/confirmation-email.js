/**
 * The "thank you for contacting us" email sent to a visitor after they submit
 * the contact form (see netlify/functions/submission-created.mjs).
 *
 * The wording lives in content/home/<lang>.json under contact.confirmationEmail,
 * so it is edited in the CMS and translated like the rest of the home page.
 * Only the visitor's first name is taken from the submission, and only when it
 * looks like a name: anything else typed into the form never reaches the email,
 * so the form cannot be used to send someone else a message of an attacker's
 * choosing.
 */
import { LANGUAGES, SOURCE_LANGUAGE } from './languages.js';
import ar from '../content/home/ar.json' with { type: 'json' };
import de from '../content/home/de.json' with { type: 'json' };
import en from '../content/home/en.json' with { type: 'json' };
import es from '../content/home/es.json' with { type: 'json' };
import fr from '../content/home/fr.json' with { type: 'json' };
import ko from '../content/home/ko.json' with { type: 'json' };
import pt from '../content/home/pt.json' with { type: 'json' };
import ru from '../content/home/ru.json' with { type: 'json' };
import uk from '../content/home/uk.json' with { type: 'json' };
import yue from '../content/home/yue.json' with { type: 'json' };
import zhCN from '../content/home/zh-CN.json' with { type: 'json' };

const HOME = { ar, de, en, es, fr, ko, pt, ru, uk, yue, 'zh-CN': zhCN };
const BY_CODE = Object.fromEntries(LANGUAGES.map((l) => [l.code, l]));

const EMAIL_RE = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]{2,}$/;

/** The first name, if it is a plausible name; otherwise '' (generic greeting). */
export function cleanName(value) {
  const name = String(value ?? '').replace(/\s+/g, ' ').trim();
  if (!name || name.length > 40) return '';
  // No links, addresses or markup: those are how spammers abuse auto-replies.
  if (/https?:|www\.|[<>@/\\:{}[\]|]|\.[a-z]{2,}\b/i.test(name)) return '';
  return name;
}

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const SITE_URL = 'https://biogenaisolutions.com';

/**
 * The visitor's "Interested in" choice, but only if it is one of the form's
 * own options (in the page language or English). Anything else, such as text
 * posted by a bot, is dropped and the sentence without it is used.
 */
export function cleanInterest(value, code) {
  const choice = String(value ?? '').trim();
  if (!choice) return '';
  const options = [
    ...(HOME[code]?.contact?.form?.interestOptions ?? []),
    ...HOME[SOURCE_LANGUAGE].contact.form.interestOptions,
  ];
  return options.includes(choice) ? choice : '';
}

/**
 * The English name of the visitor's "Interested in" choice. The options are
 * translated, so a visitor on the Spanish page sends "Bioinformática"; the
 * team gets "Bioinformatics". Unknown values are returned as typed.
 */
export function interestInEnglish(value, code) {
  const choice = String(value ?? '').trim();
  const english = HOME[SOURCE_LANGUAGE].contact.form.interestOptions;
  const i = (HOME[code]?.contact?.form?.interestOptions ?? []).indexOf(choice);
  return i >= 0 && english[i] ? english[i] : choice;
}

/** The submission's language code, if it is one of the site's languages. */
export const languageOf = (data = {}) => (BY_CODE[data.language] ? data.language : SOURCE_LANGUAGE);
export { escapeHtml, EMAIL_RE };

/**
 * Build the email for one submission's fields, or return null when there is
 * no usable address. `data` is Netlify's payload.data: field name -> value.
 */
export function buildConfirmation(data = {}) {
  const to = String(data.email ?? '').trim();
  if (to.length > 254 || !EMAIL_RE.test(to)) return null;

  const code = BY_CODE[data.language] ? data.language : SOURCE_LANGUAGE;
  // Per-field fallback to English, for text not translated yet.
  const t = {
    ...HOME[SOURCE_LANGUAGE].contact.confirmationEmail,
    ...HOME[code]?.contact?.confirmationEmail,
  };
  const { dir, prefix } = BY_CODE[code];
  const website = `${SITE_URL}${prefix}/`;

  const name = cleanName(data['First Name']);
  const greeting = name ? t.greeting.replace('{name}', name) : t.greetingNoName;
  const interest = cleanInterest(data['Interested In'], code);
  const [beforeInterest, afterInterest] = t.received.split('{interest}');

  const paragraphs = [t.intro, null /* the "received" line */, t.outlook, t.thanks];
  const received = interest ? `${beforeInterest}${interest}${afterInterest ?? ''}` : t.receivedNoInterest;

  const text = [
    greeting, '',
    t.intro, '',
    received, '',
    t.outlook, '',
    t.thanks, '',
    t.signoff,
    t.team,
    t.company,
    `${t.websiteLabel} ${t.websiteName} (${website})`,
  ].join('\n');

  const e = escapeHtml;
  const p = (inner) => `<p style="margin:0 0 16px">${inner}</p>`;
  const receivedHtml = interest
    ? `${e(beforeInterest)}<strong>${e(interest)}</strong>${e(afterInterest ?? '')}`
    : e(t.receivedNoInterest);
  const html =
    `<div lang="${code}" dir="${dir}" style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#1f2937;max-width:640px">` +
    p(e(greeting)) +
    paragraphs.map((s) => p(s === null ? receivedHtml : e(s))).join('') +
    `<p style="margin:0">${e(t.signoff)}<br>${e(t.team)}<br><strong>${e(t.company)}</strong><br>` +
    `${e(t.websiteLabel)} <a href="${website}" style="color:#3658F5">${e(t.websiteName)}</a></p>` +
    `</div>`;

  return { to, subject: t.subject, text, html, language: code };
}
