/**
 * Emails sent after each contact form submission:
 *   1. to the visitor: "Thank You for Contacting BioGenAI Solutions"
 *      (lib/confirmation-email.js), in the language of the page they used;
 *   2. to the team: "New BioGenAI Contact Inquiry" (lib/inquiry-email.js),
 *      to the addresses in INQUIRY_NOTIFY_TO. Replying answers the visitor.
 *
 * Netlify runs a function with this exact file name automatically for every
 * form submission it accepts (submissions it flags as spam do not trigger it).
 *
 * Environment variables (Netlify → Project configuration → Environment
 * variables):
 *   SMTP_USER          the full Purelymail address to send from (secret)
 *   SMTP_PASS          its password or app password (secret)
 *   SMTP_HOST          optional, defaults to smtp.purelymail.com
 *   INQUIRY_NOTIFY_TO  optional: who gets the team email, comma-separated,
 *                      e.g. "ernest@example.com, sales@example.com".
 *                      Unset: no team email (Netlify's own notifications
 *                      still work as configured in the Netlify UI).
 * Without SMTP_USER and SMTP_PASS nothing is sent and the form works as before.
 */
import nodemailer from 'nodemailer';
import { buildConfirmation, EMAIL_RE } from '../../lib/confirmation-email.js';
import { buildInquiry } from '../../lib/inquiry-email.js';

const ok = { statusCode: 200, body: '' };

export const handler = async (event) => {
  let payload;
  try {
    ({ payload } = JSON.parse(event.body));
  } catch {
    return { statusCode: 400, body: 'Bad request' };
  }
  if (payload?.form_name !== 'contact') return ok;

  const { SMTP_USER, SMTP_PASS, SMTP_HOST, INQUIRY_NOTIFY_TO } = process.env;
  if (!SMTP_USER || !SMTP_PASS) {
    console.warn('Emails skipped: SMTP_USER / SMTP_PASS are not set.');
    return ok;
  }

  const transporter = nodemailer.createTransport({
    host: SMTP_HOST || 'smtp.purelymail.com',
    port: 465,
    secure: true,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
  const from = { name: 'BioGenAI Solutions', address: SMTP_USER };
  const data = payload.data ?? {};
  const jobs = [];

  // 1. Thank-you email to the visitor.
  const confirmation = buildConfirmation(data);
  if (confirmation) {
    jobs.push(
      transporter
        .sendMail({
          from,
          to: confirmation.to,
          subject: confirmation.subject,
          text: confirmation.text,
          html: confirmation.html,
          // An automatic reply: stops the visitor's out-of-office from
          // answering it and starting a loop.
          headers: { 'Auto-Submitted': 'auto-replied' },
        })
        .then(() => console.log(`Confirmation email sent (${confirmation.language}).`))
        .catch((err) => console.error('Confirmation email failed:', err.message)),
    );
  } else {
    console.warn('Confirmation email skipped: the submission has no valid email address.');
  }

  // 2. Inquiry email to the team.
  const team = String(INQUIRY_NOTIFY_TO ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => EMAIL_RE.test(s));
  if (team.length) {
    const inquiry = buildInquiry(data);
    jobs.push(
      transporter
        .sendMail({ from, to: team, replyTo: inquiry.replyTo, subject: inquiry.subject, text: inquiry.text, html: inquiry.html })
        .then(() => console.log(`Inquiry email sent to ${team.length} address(es).`))
        .catch((err) => console.error('Inquiry email failed:', err.message)),
    );
  }

  // The submission itself is already saved in Netlify; a failed email is
  // logged (Cloud compute → Functions → submission-created) and not retried.
  await Promise.all(jobs);
  return ok;
};
