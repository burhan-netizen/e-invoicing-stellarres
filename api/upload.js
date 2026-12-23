import { uploadFile } from '../lib/google.js';
import { readTicket, readRaw } from '../lib/ticket.js';

// Receives one document (or one part of a large one) straight from the browser and stores it in the submission's Google Drive folder.
const SLOT = /^(tradeLicenceFile|vatCertFile|ctCertFile|ejariFile|auditFile|(owners|ubo|signatories)\.\d{1,2}\.(passport|visa|eid))$/;
const MAX_PART = 4 * 1024 * 1024;
const safe = s => String(s || 'document').replace(/[\\/:*?"<>|#%]+/g, '').replace(/\s+/g, ' ').trim().slice(0, 100) || 'document';
const sniff = b => (b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46) ? 'application/pdf'
  : (b[0] === 0xff && b[1] === 0xd8) ? 'image/jpeg' : (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) ? 'image/png' : '';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });
  const ticket = readTicket(req);
  if (!ticket) return res.status(401).json({ ok: false, error: 'This upload session has expired. Please reload the page and submit again.' });
  const q = req.query || {};
  const slot = String(q.slot || ''), n = parseInt(q.n, 10), part = parseInt(q.part, 10), parts = parseInt(q.parts, 10);
  if (!SLOT.test(slot) || !(n >= 0 && n < 20) || !(parts >= 1 && parts <= 4) || !(part >= 1 && part <= parts)) return res.status(400).json({ ok: false, error: 'Invalid upload.' });
  let body;
  try { body = await readRaw(req, MAX_PART); } catch (e) { return res.status(413).json({ ok: false, error: 'This file part is too large.' }); }
  if (!body.length) return res.status(400).json({ ok: false, error: 'Empty file.' });
  // The first part must really be a PDF, JPG or PNG.
  const type = part === 1 ? sniff(body) : 'application/octet-stream';
  if (part === 1 && !type) return res.status(400).json({ ok: false, error: 'Only PDF, JPG or PNG files can be uploaded.' });
  const name = `${slot} ${n + 1}${parts > 1 ? ` part ${part} of ${parts}` : ''} - ${safe(q.name)}`;
  try {
    const id = await uploadFile(ticket.f, name, body, type);
    return res.status(200).json({ ok: true, id });
  } catch (e) {
    console.error('upload', e.message);
    return res.status(502).json({ ok: false, error: 'The upload did not go through' });
  }
}
