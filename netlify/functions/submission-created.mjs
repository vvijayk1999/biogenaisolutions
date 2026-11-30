/**
 * Sends the visitor a "thank you for contacting us" email after they submit
 * the contact form.
 *
 * Netlify runs a function with this exact file name automatically for every
 * form submission it accepts (submissions it flags as spam do not trigger it).
 *
 * Needs these environment variables in Netlify (Project configuration →
 * Environment variables), both marked "Contains secret values":
 *   SMTP_USER  the full Purelymail address to send from, e.g. contact@biogenaisolutions.com
 *   SMTP_PASS  that mailbox's password
 * Optional:
 *   SMTP_HOST  defaults to smtp.purelymail.com
 * Without SMTP_USER and SMTP_PASS nothing is sent and the form works as before.
 */
import nodemailer from 'nodemailer';
import { buildConfirmation } from '../../lib/confirmation-email.js';

const ok = { statusCode: 200, body: '' };

export const handler = async (event) => {
  let payload;
  try {
    ({ payload } = JSON.parse(event.body));
  } catch {
    return { statusCode: 400, body: 'Bad request' };
  }
  if (payload?.form_name !== 'contact') return ok;

  const { SMTP_USER, SMTP_PASS, SMTP_HOST } = process.env;
  if (!SMTP_USER || !SMTP_PASS) {
    console.warn('Confirmation email skipped: SMTP_USER / SMTP_PASS are not set.');
    return ok;
  }

  const mail = buildConfirmation(payload.data);
  if (!mail) {
    console.warn('Confirmation email skipped: the submission has no valid email address.');
    return ok;
  }

  const transporter = nodemailer.createTransport({
    host: SMTP_HOST || 'smtp.purelymail.com',
    port: 465,
    secure: true,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });

  try {
    await transporter.sendMail({
      from: { name: 'BioGenAI Solutions', address: SMTP_USER },
      to: mail.to,
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
      // Marks this as an automatic reply, so the visitor's own auto-responder
      // (out-of-office etc.) does not answer it and start a loop.
      headers: { 'Auto-Submitted': 'auto-replied' },
    });
    console.log(`Confirmation email sent (${mail.language}).`);
  } catch (err) {
    // The submission itself is already saved and the team notified; a failed
    // confirmation is logged (Netlify → Logs → Functions) and not retried.
    console.error('Confirmation email failed:', err.message);
  }
  return ok;
};
