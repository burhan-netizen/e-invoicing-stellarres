// Zoho Mail: every email goes out from accounts@stellarres.com, through one Self Client refresh token (see README).

// ---------------------------------------------------------------- data centres

// ZOHO_DC is the ending of the Zoho address the account signs in at: com, eu, in, com.au, jp, ca, ae or sa.
const DC = String(process.env.ZOHO_DC || 'com').trim().replace(/^\./, '');
const host = sub => (DC === 'ca' ? `${sub}.zohocloud.ca` : `${sub}.zoho.${DC}`);
const URLS = {
  accounts: process.env.ZOHO_ACCOUNTS_URL || `https://${host('accounts')}`,
  mail: process.env.ZOHO_MAIL_URL || `https://${host('mail')}`,
};

export class ZohoError extends Error {
  constructor(where, status, detail) { super(`${where} failed (${status}): ${String(detail).slice(0, 400)}`); this.status = status; }
}

// ---------------------------------------------------------------- tokens

// Zoho only allows a few new access tokens per refresh token every few minutes, so one token (valid for an hour)
// is reused while this server instance is warm.
let cached = null;
async function accessToken({ fresh = false } = {}) {
  if (!fresh && cached && cached.exp > Date.now() + 120000) return cached.token;
  const { ZOHO_CLIENT_ID: id, ZOHO_CLIENT_SECRET: secret, ZOHO_REFRESH_TOKEN: refresh } = process.env;
  if (!id || !secret || !refresh) throw new Error('Zoho is not connected yet (ZOHO_CLIENT_ID, ZOHO_CLIENT_SECRET, ZOHO_REFRESH_TOKEN).');
  const r = await fetch(`${URLS.accounts}/oauth/v2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ refresh_token: refresh, client_id: id, client_secret: secret, grant_type: 'refresh_token' }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.access_token) throw new ZohoError('Zoho sign-in', r.status, d.error || JSON.stringify(d));
  cached = { token: d.access_token, exp: Date.now() + (Number(d.expires_in) || 3600) * 1000 };
  return cached.token;
}
async function zfetch(where, url, opts = {}, { retry = true } = {}) {
  const token = await accessToken();
  const r = await fetch(url, { ...opts, headers: { Authorization: `Zoho-oauthtoken ${token}`, ...(opts.headers || {}) } });
  if (r.status === 401 && retry) { await accessToken({ fresh: true }); return zfetch(where, url, opts, { retry: false }); }
  return r;
}
async function zjson(where, url, opts) {
  const r = await zfetch(where, url, opts);
  const text = await r.text();
  let d = null; try { d = JSON.parse(text); } catch { /* not JSON */ }
  if (!r.ok || !d) throw new ZohoError(where, r.status, text);
  return d;
}

// ---------------------------------------------------------------- Zoho Mail

let mailAccount = null;
async function mailAccountId() {
  if (process.env.ZOHO_MAIL_ACCOUNT_ID) return process.env.ZOHO_MAIL_ACCOUNT_ID;
  if (mailAccount) return mailAccount;
  const d = await zjson('Zoho Mail accounts', `${URLS.mail}/api/accounts`);
  const from = mailFrom().toLowerCase();
  const list = Array.isArray(d.data) ? d.data : [];
  const hit = list.find(a => (a.sendMailDetails || []).some(s => String(s.fromAddress || '').toLowerCase() === from)) ||
    list.find(a => String(a.primaryEmailAddress || a.mailboxAddress || '').toLowerCase() === from) || list[0];
  if (!hit) throw new Error('No Zoho Mail account found for this login.');
  mailAccount = String(hit.accountId);
  return mailAccount;
}
export const mailFrom = () => (process.env.MAIL_FROM || 'accounts@stellarres.com').trim();

async function uploadAttachment(accountId, name, bytes, inline = false) {
  const q = new URLSearchParams({ fileName: name, ...(inline ? { isInline: 'true' } : {}) });
  const d = await zjson('Zoho Mail attachment upload', `${URLS.mail}/api/accounts/${accountId}/messages/attachments?${q}`,
    { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: bytes });
  const a = Array.isArray(d.data) ? d.data[0] : d.data;
  if (!a || !a.storeName) throw new Error('Zoho Mail did not accept the attachment.');
  return a;
}

// The logo is uploaded as an inline image so it shows even where remote images are blocked.
// If that fails, the email falls back to the logo on the form site.
let logoCache = null;
async function inlineLogo(accountId, origin) {
  if (logoCache && logoCache.at > Date.now() - 20 * 60000) return logoCache.url;
  try {
    const { readFileSync } = await import('node:fs');
    const bytes = readFileSync(new URL('./assets/stellarres-logo-email.png', import.meta.url));
    const a = await uploadAttachment(accountId, 'stellarres-logo.png', bytes, true);
    if (a.url) { logoCache = { url: a.url, at: Date.now() }; return a.url; }
  } catch (e) { console.error('Inline logo upload failed', e.message); }
  return `${origin}/logo-email.png`;
}

// attachments: [{ name, bytes }]. html may contain {{LOGO}}, replaced with the logo address.
export async function sendMail({ to, cc, subject, html, attachments = [], origin }) {
  const accountId = await mailAccountId();
  const list = [];
  for (const a of attachments) {
    const up = await uploadAttachment(accountId, a.name, a.bytes);
    list.push({ storeName: up.storeName, attachmentPath: up.attachmentPath, attachmentName: up.attachmentName || a.name });
  }
  const content = html.includes('{{LOGO}}') ? html.split('{{LOGO}}').join(await inlineLogo(accountId, origin || '')) : html;
  const body = { fromAddress: mailFrom(), toAddress: [].concat(to).filter(Boolean).join(','), subject, content, mailFormat: 'html', askReceipt: 'no' };
  if (cc) body.ccAddress = [].concat(cc).filter(Boolean).join(',');
  if (list.length) body.attachments = list;
  return zjson('Zoho Mail send', `${URLS.mail}/api/accounts/${accountId}/messages`,
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
}
