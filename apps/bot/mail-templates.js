const { escapeHtml } = require('./mail');

const FONT = 'font-family:Arial,Helvetica,sans-serif;';
const CELL = `padding:16px 24px;${FONT}font-size:16px;line-height:1.5;color:#111111;`;
const BUTTON = `display:inline-block;padding:12px 20px;${FONT}font-size:16px;background:#2563eb;color:#ffffff;text-decoration:none;border-radius:6px;`;

function layout(heading, body, link, label) {
  const href = escapeHtml(link);
  const html = [
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;">',
    `<tr><td align="center" style="padding:32px 16px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:8px;">`,
    `<tr><td style="${CELL}font-size:20px;font-weight:bold;">${escapeHtml(heading)}</td></tr>`,
    `<tr><td style="${CELL}">${escapeHtml(body)}</td></tr>`,
    `<tr><td style="${CELL}"><a href="${href}" style="${BUTTON}">${escapeHtml(label)}</a></td></tr>`,
    `<tr><td style="${CELL}font-size:13px;color:#52525b;">If the button does not work, open this link:<br>${href}</td></tr>`,
    '</table></td></tr>',
    '</table>',
  ].join('');
  const text = [heading, '', body, '', link].join('\n');
  return { subject: heading, html, text };
}

function verificationEmail({ link }) {
  return layout(
    'Verify your View Once email',
    'Confirm your email address to finish setting up your account.',
    link,
    'Verify email',
  );
}

function resetEmail({ link }) {
  return layout(
    'Reset your View Once password',
    'Use the button below to choose a new password. If you did not ask for this, ignore this email.',
    link,
    'Reset password',
  );
}

module.exports = { verificationEmail, resetEmail };
