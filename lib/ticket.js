// Upload tickets: a sealed, short-lived pass that the browser sends back with every document part and with the final submit.
// It holds the submission's Google Drive folder, so the browser never sees it in readable form and cannot change it.
import crypto from 'node:crypto';

const key = () => crypto.createHash('sha256').update(`seal:${process.env.FORM_SECRET || ''}`).digest();
function seal(obj) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const data = Buffer.concat([c.update(JSON.stringify(obj), 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), data]).toString('base64url');
}
function unseal(str) {
  try {
    const b = Buffer.from(String(str || ''), 'base64url'), d = crypto.createDecipheriv('aes-256-gcm', key(), b.subarray(0, 12), { authTagLength: 16 });
    d.setAuthTag(b.subarray(12, 28));
    return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8'));
  } catch { return null; }
}

export const makeTicket = ({ session, folder }) => seal({ s: session, f: folder, exp: Date.now() + 2 * 60 * 60 * 1000 });

export function readTicket(req) {
  if (!process.env.FORM_SECRET) return null;
  const t = unseal(req.headers['x-upload-ticket']);
  return t && t.s && t.f && t.exp > Date.now() ? t : null;
}

export async function readRaw(req, limit) {
  if (Buffer.isBuffer(req.body)) return req.body;
  const chunks = []; let size = 0;
  for await (const c of req) { size += c.length; if (size > limit) throw Object.assign(new Error('Too large'), { code: 413 }); chunks.push(c); }
  return Buffer.concat(chunks);
}
