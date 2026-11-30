const env = process.env;

module.exports = {
  price: Number(env.PRICE || 5000),
  currency: env.PRICE_CURRENCY || 'NGN',
  planDays: Number(env.PLAN_DAYS || 30),
  bankName: env.BANK_NAME || '',
  accountName: env.ACCOUNT_NAME || '',
  accountNumber: env.ACCOUNT_NUMBER || '',
  adminPassword: env.ADMIN_PASSWORD || '',
  gmailUser: env.GMAIL_USER || '',
  gmailAppPassword: env.GMAIL_APP_PASSWORD || '',
  webUrl: (env.WEB_URL || 'http://localhost:3000').replace(/\/+$/, '')
};
