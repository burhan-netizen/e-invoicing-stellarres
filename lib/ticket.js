// Upload tickets: a sealed, short-lived pass that the browser sends back with every document part and with the final submit.
// It holds the submission's WorkDrive folder and a Zoho access token, so the browser never sees either in readable form.
import { seal, unseal, useToken } from './zoho.js';

export const makeTicket = ({ session, folder, token, tokenExp }) =>
  seal({ s: session, f: folder, t: token, te: tokenExp, exp: Date.now() + 2 * 60 * 60 * 1000 });

export function readTicket(req) {
  const t = unseal(req.headers['x-upload-ticket']);
  if (!t || !t.s || !t.f || !(t.exp > Date.now())) return null;
  if (t.t && t.te > Date.now() + 60000) useToken(t.t, t.te);
  return t;
}

export async function readRaw(req, limit) {
  if (Buffer.isBuffer(req.body)) return req.body;
  const chunks = []; let size = 0;
  for await (const c of req) { size += c.length; if (size > limit) throw Object.assign(new Error('Too large'), { code: 413 }); chunks.push(c); }
  return Buffer.concat(chunks);
}
