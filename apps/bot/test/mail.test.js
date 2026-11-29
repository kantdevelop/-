const test = require('node:test');
const assert = require('node:assert');
const { escapeHtml } = require('../mail');
const { verificationEmail, resetEmail } = require('../mail-templates');

test('escapes interpolated markup', () => {
  assert.equal(escapeHtml('<a & b>'), '&lt;a &amp; b&gt;');
});

test('verification mail carries the link in html and text', () => {
  const mail = verificationEmail({ link: 'https://app.test/verify?token=abc' });
  assert.match(mail.subject, /verify/i);
  assert.ok(mail.html.includes('https://app.test/verify?token=abc'));
  assert.ok(mail.text.includes('https://app.test/verify?token=abc'));
  assert.equal(/[\r\n]/.test(mail.subject), false);
});

test('reset mail carries the link', () => {
  const mail = resetEmail({ link: 'https://app.test/reset?token=xyz' });
  assert.ok(mail.html.includes('https://app.test/reset?token=xyz'));
  assert.ok(mail.text.includes('https://app.test/reset?token=xyz'));
});
