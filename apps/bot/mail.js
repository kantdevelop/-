const nodemailer = require('nodemailer');

let transport;

function getTransport() {
  if (!transport) {
    transport = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD,
      },
      // Blocked networks drop SMTP packets silently; fail the request in seconds
      // instead of letting nodemailer's 2-minute default hang signup.
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    });
  }
  return transport;
}

const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => HTML_ESCAPES[ch]);
}

async function sendMail(args) {
  try {
    const { to, subject, html, text } = args || {};
    if (!process.env.GMAIL_USER) return { ok: false, error: 'GMAIL_USER is not set.' };
    if (!process.env.GMAIL_APP_PASSWORD) {
      console.log(`[mail] ${subject}\n${text}`);
      return { ok: true };
    }
    await getTransport().sendMail({ from: process.env.GMAIL_USER, to, subject, html, text });
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error?.message ?? error) };
  }
}

module.exports = { sendMail, escapeHtml };
