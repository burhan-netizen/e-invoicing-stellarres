// Zoho connection: OAuth tokens, Zoho Mail, WorkDrive and Zoho Sheet.
// Everything runs on Stellarres' own Zoho account, through one Self Client refresh token (see README).
import crypto from 'node:crypto';

// ---------------------------------------------------------------- data centres

// ZOHO_DC is the ending of the Zoho address the account signs in at: com, eu, in, com.au, jp, ca, ae or sa.
const DC = String(process.env.ZOHO_DC || 'com').trim().replace(/^\./, '');
const DOWNLOAD = { com: 'download.zoho.com', eu: 'download.zoho.eu', in: 'download.zoho.in', 'com.au': 'download.zoho.com.au',
  jp: 'download.zoho.jp', ca: 'download.zohocloud.ca', ae: 'files.zoho.ae', sa: 'files.zoho.sa', 'com.cn': 'download.zoho.com.cn' };
const host = sub => (DC === 'ca' ? `${sub}.zohocloud.ca` : `${sub}.zoho.${DC}`);
export const URLS = {
  accounts: process.env.ZOHO_ACCOUNTS_URL || `https://${host('accounts')}`,
  apis: process.env.ZOHO_API_URL || (DC === 'ca' ? 'https://www.zohoapis.ca' : `https://www.zohoapis.${DC}`),
  mail: process.env.ZOHO_MAIL_URL || `https://${host('mail')}`,
  sheet: process.env.ZOHO_SHEET_URL || `https://${host('sheet')}`,
  download: process.env.ZOHO_DOWNLOAD_URL || `https://${DOWNLOAD[DC] || 'download.zoho.com'}`,
  workdrive: process.env.ZOHO_WORKDRIVE_URL || `https://${host('workdrive')}`,
};

export class ZohoError extends Error {
  constructor(where, status, detail) { super(`${where} failed (${status}): ${String(detail).slice(0, 400)}`); this.status = status; }
}

// ---------------------------------------------------------------- tokens

// Zoho only allows a few new access tokens per refresh token every few minutes, so one token (valid for an hour)
// is reused: kept in memory while this server instance is warm, and handed to the browser sealed inside the
// signed upload ticket so every upload and the final submit reuse the same token.
let cached = null;
export async function accessToken({ fresh = false } = {}) {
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
export const useToken = (token, expMs) => { if (token) cached = { token, exp: expMs || Date.now() + 30 * 60000 }; };

// Sealing (AES-256-GCM) so the token travels inside the ticket without being readable.
const key = () => crypto.createHash('sha256').update(`seal:${process.env.FORM_SECRET || ''}`).digest();
export function seal(obj) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const data = Buffer.concat([c.update(JSON.stringify(obj), 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), data]).toString('base64url');
}
export function unseal(str) {
  try {
    const b = Buffer.from(String(str || ''), 'base64url'), d = crypto.createDecipheriv('aes-256-gcm', key(), b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8'));
  } catch { return null; }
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

// ---------------------------------------------------------------- WorkDrive

const wdId = d => (d && d.data && (d.data.id || (d.data.attributes && d.data.attributes.resource_id))) || (d && d.resourceId) || '';
export const workdriveLink = id => `${URLS.workdrive}/file/${id}`;
export const workdriveFolderLink = id => `${URLS.workdrive}/folder/${id}`;

export async function createFolder(parentId, name) {
  const d = await zjson('WorkDrive create folder', `${URLS.apis}/workdrive/api/v1/files`, {
    method: 'POST', headers: { 'Content-Type': 'application/vnd.api+json', Accept: 'application/vnd.api+json' },
    body: JSON.stringify({ data: { attributes: { name: String(name).slice(0, 190), parent_id: parentId }, type: 'files' } }),
  });
  const id = wdId(d);
  if (!id) throw new Error('WorkDrive did not return the new folder.');
  return id;
}

export async function renameFile(id, name) {
  await zjson('WorkDrive rename', `${URLS.apis}/workdrive/api/v1/files/${id}`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/vnd.api+json', Accept: 'application/vnd.api+json' },
    body: JSON.stringify({ data: { attributes: { name: String(name).slice(0, 190) }, type: 'files' } }),
  });
}

// Moves a file to the WorkDrive trash (status 51), where it can still be restored.
export async function trashFile(id) {
  await zjson('WorkDrive trash', `${URLS.apis}/workdrive/api/v1/files/${id}`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/vnd.api+json', Accept: 'application/vnd.api+json' },
    body: JSON.stringify({ data: { attributes: { status: '51' }, type: 'files' } }),
  });
}

export async function uploadFile(parentId, name, bytes, mimeType = 'application/octet-stream') {
  const form = new FormData();
  form.append('filename', String(name).slice(0, 190));
  form.append('parent_id', parentId);
  form.append('override-name-exist', 'false');
  form.append('content', new Blob([bytes], { type: mimeType }), String(name).slice(0, 190));
  const d = await zjson('WorkDrive upload', `${URLS.apis}/workdrive/api/v1/upload`, { method: 'POST', body: form });
  const item = Array.isArray(d.data) ? d.data[0] : d.data;
  const id = item && item.attributes && (item.attributes.resource_id || item.attributes.resourceId) || (item && item.id);
  if (!id) throw new Error('WorkDrive did not return the uploaded file.');
  return String(id);
}

export async function downloadFile(id) {
  const r = await zfetch('WorkDrive download', `${URLS.download}/v1/workdrive/download/${id}`);
  if (!r.ok) throw new ZohoError('WorkDrive download', r.status, await r.text().catch(() => ''));
  return new Uint8Array(await r.arrayBuffer());
}

// ---------------------------------------------------------------- Zoho Sheet

const sheetId = () => {
  const id = process.env.ZOHO_SHEET_ID;
  if (!id) throw new Error('ZOHO_SHEET_ID is not set.');
  return id;
};
async function sheetCall(method, params) {
  const d = await zjson(`Zoho Sheet ${method}`, `${URLS.sheet}/api/v2/${sheetId()}?method=${encodeURIComponent(method)}`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(Object.fromEntries(Object.entries(params).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]))),
  });
  if (d.status && d.status !== 'success') throw new ZohoError(`Zoho Sheet ${method}`, 200, JSON.stringify(d));
  return d;
}
// Zoho Sheet reads text that starts with = + - or @ as a formula. Phone numbers become "(+971) 50 123 4567";
// anything else gets a leading apostrophe, which keeps it as plain text.
const cellText = v => {
  const s = v == null ? '' : String(v);
  return s.split('\n').map(line => (/^\+\d/.test(line) ? line.replace(/^\+(\d+)/, '(+$1)') : /^[=+\-@]/.test(line) ? `'${line}` : line)).join('\n');
};
const cleanRow = row => Object.fromEntries(Object.entries(row).map(([k, v]) => [k, cellText(v)]));

export const sheet = {
  list: async () => (await sheetCall('worksheet.list', {})).worksheet_names || [],
  add: (worksheet, rows) => sheetCall('worksheet.records.add', { worksheet_name: worksheet, json_data: [].concat(rows).map(cleanRow) }),
  // Returns every row as an object of { header: value, row_index }.
  fetch: async (worksheet, extra = {}) => {
    const out = [];
    for (let start = 1; ; start += 1000) {
      const d = await sheetCall('worksheet.records.fetch', { worksheet_name: worksheet, records_start_index: String(start), count: '1000', ...extra });
      const recs = d.records || [];
      out.push(...recs);
      if (recs.length < 1000) return out;
    }
  },
  updateRow: (worksheet, rowIndex, data) => sheetCall('worksheet.records.update', { worksheet_name: worksheet, row_index: String(rowIndex), data: cleanRow(data) }),
};
