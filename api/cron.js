import crypto from 'node:crypto';
import { runBatch } from '../lib/sender.js';

// Called every 15 minutes by the GitHub Actions workflow in .github/workflows/send-emails.yml.
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };

export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !same(req.headers.authorization || '', `Bearer ${secret}`)) return res.status(401).json({ ok: false, error: 'Unauthorised' });
  try {
    const out = await runBatch({ reason: 'schedule' });
    return res.status(200).json({ ok: true, ...out });
  } catch (e) {
    console.error('cron', e.message);
    return res.status(500).json({ ok: false, error: e.message });
  }
}
