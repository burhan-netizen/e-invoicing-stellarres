import crypto from 'node:crypto';
import { accessToken, createFolder } from '../lib/zoho.js';
import { makeTicket } from '../lib/ticket.js';

// Starts a submission: makes its own folder in Stellarres' WorkDrive and returns a sealed upload ticket.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  res.setHeader('Cache-Control', 'no-store');
  const parent = process.env.ZOHO_WORKDRIVE_FOLDER_ID;
  if (!parent || !process.env.FORM_SECRET) return res.status(500).json({ error: 'Uploads are not configured yet.' });
  try {
    const token = await accessToken();
    const session = crypto.randomBytes(6).toString('hex');
    const ymd = new Date().toISOString().slice(0, 10);
    const folder = await createFolder(parent, `Upload in progress ${ymd} ${session}`);
    return res.status(200).json({ token: makeTicket({ session, folder, token, tokenExp: Date.now() + 50 * 60000 }) });
  } catch (e) {
    console.error('upload-token', e.message);
    return res.status(502).json({ error: 'We could not start the document upload. Please try again in a minute.' });
  }
}
