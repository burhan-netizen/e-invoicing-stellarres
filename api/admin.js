import crypto from 'node:crypto';
import { sheet, URLS } from '../lib/zoho.js';
import { TABS, readSettings, writeSetting, log, RECIPIENT_COLUMNS, SUBMISSION_COLUMNS, PEOPLE_COLUMNS, LOG_COLUMNS, SETTINGS_COLUMNS } from '../lib/sheet.js';
import { runBatch, recipientStats, sendOne, siteUrl } from '../lib/sender.js';

// Admin page actions (public/admin.html). Protected by ADMIN_PASSWORD.
const same = (a, b) => { const x = crypto.createHash('sha256').update(String(a)).digest(), y = crypto.createHash('sha256').update(String(b)).digest(); return crypto.timingSafeEqual(x, y); };

async function sheetCheck() {
  const tabs = (await sheet.list()).map(t => t.worksheet_name);
  const want = { [TABS.recipients]: RECIPIENT_COLUMNS, [TABS.settings]: SETTINGS_COLUMNS, [TABS.submissions]: SUBMISSION_COLUMNS(), [TABS.people]: PEOPLE_COLUMNS(), [TABS.log]: LOG_COLUMNS };
  return Object.keys(want).map(t => ({ tab: t, ok: tabs.includes(t) }));
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });
  res.setHeader('Cache-Control', 'no-store');
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw) return res.status(500).json({ ok: false, error: 'ADMIN_PASSWORD is not set.' });
  if (!same(req.headers['x-admin-password'] || '', pw)) { await new Promise(r => setTimeout(r, 800)); return res.status(401).json({ ok: false, error: 'Wrong password.' }); }
  const { action, mode, email } = req.body || {};
  try {
    if (action === 'status') {
      const [settings, stats, tabs] = await Promise.all([readSettings(), recipientStats(), sheetCheck()]);
      return res.status(200).json({ ok: true, settings: settings.map, stats, tabs, sheetUrl: process.env.ZOHO_SHEET_ID ? `${URLS.sheet}/sheet/open/${process.env.ZOHO_SHEET_ID}` : '', siteUrl: siteUrl() });
    }
    if (action === 'start') {
      if (!['Invitations', 'Reminders'].includes(mode)) return res.status(400).json({ ok: false, error: 'Unknown mode.' });
      const settings = await readSettings();
      await writeSetting(settings, 'Sending', mode);
      const out = await runBatch({ reason: 'started from admin page' });
      return res.status(200).json({ ok: true, ...out });
    }
    if (action === 'pause') {
      const settings = await readSettings();
      await writeSetting(settings, 'Sending', 'Off');
      return res.status(200).json({ ok: true, message: 'Sending switched off.' });
    }
    if (action === 'test') {
      const to = String(email || '').trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return res.status(400).json({ ok: false, error: 'Enter a valid email address.' });
      const settings = await readSettings();
      await sendOne({ kind: mode === 'Reminders' ? 'reminder' : 'invite', to, name: 'Test', company: 'Test Company LLC', invite: 'TEST', settings });
      await log({ Type: 'Test', Email: to, Company: '', Result: 'Sent', Detail: mode === 'Reminders' ? 'Reminder' : 'Invitation' });
      return res.status(200).json({ ok: true, message: `Test email sent to ${to}.` });
    }
    return res.status(400).json({ ok: false, error: 'Unknown action.' });
  } catch (e) {
    console.error('admin', action, e.message);
    return res.status(500).json({ ok: false, error: e.message });
  }
}
