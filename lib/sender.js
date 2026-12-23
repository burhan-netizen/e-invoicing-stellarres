// Sends invitations and reminders from the Recipients tab in small batches, so Zoho Mail's hourly limit is respected.
// Runs every 15 minutes (the timer in google-sheet/Code.gs calls /api/cron) and once straight away when sending is started from the admin page.
import crypto from 'node:crypto';
import { sheet } from './google.js';
import { sendMail } from './zoho.js';
import { TABS, readSettings, writeSetting, log, stamp, parseUae } from './sheet.js';
import { invitationEmail } from './email.js';

const okEmail = s => /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(s);
const newInviteId = () => `SR-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
export const siteUrl = () => String(process.env.SITE_URL || '').replace(/\/+$/, '');
export const inviteLink = id => `${siteUrl()}/?r=${encodeURIComponent(id)}`;

const norm = r => ({
  row: r.row_index,
  company: String(r.Company || '').trim(),
  name: String(r['Contact name'] || '').trim(),
  email: String(r.Email || '').trim().toLowerCase(),
  invite: String(r['Invite ID'] || '').trim(),
  status: String(r.Status || '').trim(),
  reminders: parseInt(r['Reminders sent'], 10) || 0,
  lastSent: parseUae(r['Last reminder at']) || parseUae(r['Invited at']),
});

export async function recipientStats() {
  const rows = (await sheet.fetch(TABS.recipients)).map(norm).filter(r => r.email || r.company);
  const count = s => rows.filter(r => r.status === s).length;
  return {
    total: rows.length,
    notInvited: rows.filter(r => !r.status && okEmail(r.email)).length,
    invited: count('Invited'), reminded: count('Reminded'), submitted: count('Submitted'),
    problems: rows.filter(r => r.status === 'Error' || (!r.status && !okEmail(r.email))).length,
  };
}

export async function sendOne({ kind, to, name, company, invite, settings }) {
  const { subject, html } = invitationEmail({ kind, link: inviteLink(invite), contactName: name, company, deadline: settings.map.Deadline, signOff: settings.map['Sign-off'] });
  await sendMail({ to, subject, html, origin: siteUrl() });
}

// Sends one batch. Returns a short summary for the admin page and the Settings tab.
export async function runBatch({ reason = 'schedule' } = {}) {
  if (!siteUrl()) throw new Error('SITE_URL is not set.');
  const settings = await readSettings();
  const mode = settings.map.Sending || 'Off';
  if (!['Invitations', 'Reminders'].includes(mode)) return { mode, sent: 0, message: 'Sending is off.' };
  const lock = Date.parse(settings.map['Lock until'] || '');
  if (lock && lock > Date.now()) return { mode, sent: 0, message: 'Another batch is still sending.' };
  await writeSetting(settings, 'Lock until', new Date(Date.now() + 5 * 60000).toISOString());

  const batch = Math.max(1, Math.min(25, parseInt(settings.map['Batch size'], 10) || 10));
  const gapDays = Math.max(1, parseFloat(settings.map['Days between reminders']) || 3);
  let sent = 0, failed = 0, message = '';
  try {
    const rows = (await sheet.fetch(TABS.recipients)).map(norm);
    const due = mode === 'Invitations'
      ? rows.filter(r => !r.status && okEmail(r.email))
      : rows.filter(r => (r.status === 'Invited' || r.status === 'Reminded') && okEmail(r.email) && (!r.lastSent || Date.now() - r.lastSent.getTime() >= gapDays * 86400000));
    const logRows = [];
    for (const r of due.slice(0, batch)) {
      const invite = r.invite || newInviteId();
      try {
        await sendOne({ kind: mode === 'Invitations' ? 'invite' : 'reminder', to: r.email, name: r.name, company: r.company, invite, settings });
        await sheet.updateRow(TABS.recipients, r.row, mode === 'Invitations'
          ? { 'Invite ID': invite, Status: 'Invited', 'Invited at': stamp(), Note: '' }
          : { 'Invite ID': invite, Status: 'Reminded', 'Reminders sent': String(r.reminders + 1), 'Last reminder at': stamp(), Note: '' });
        sent++;
        logRows.push({ Type: mode === 'Invitations' ? 'Invitation' : 'Reminder', Email: r.email, Company: r.company, Result: 'Sent', Detail: invite });
      } catch (e) {
        failed++;
        console.error('Send failed', r.email, e.message);
        logRows.push({ Type: mode === 'Invitations' ? 'Invitation' : 'Reminder', Email: r.email, Company: r.company, Result: 'Failed', Detail: e.message.slice(0, 300) });
        // Zoho Mail refuses everything once the hourly limit is hit: stop here and try again next run.
        if (/limit|quota|too many|blocked/i.test(e.message)) { message = 'Zoho Mail sending limit reached, the rest will go in the next run.'; break; }
        if (mode === 'Invitations') await sheet.updateRow(TABS.recipients, r.row, { Status: 'Error', Note: e.message.slice(0, 200) }).catch(() => {});
      }
    }
    await log(logRows);
    const left = due.length - sent - failed;
    if (!message) message = left > 0 ? `${left} still to send.`
      : !due.length && mode === 'Reminders' ? `Nobody is due a reminder yet: everyone pending was emailed in the last ${gapDays} days.`
      : !due.length ? 'Everyone in the Recipients tab has already been invited.'
      : `All ${mode.toLowerCase()} sent.`;
    // A round stops by itself once everyone due has had their email. Start reminders again for another round.
    if (left <= 0 && !failed) { await writeSetting(settings, 'Sending', 'Off'); message += ' Sending switched off.'; }
    return { mode, sent, failed, left: Math.max(0, left), message };
  } finally {
    await writeSetting(settings, 'Last run', stamp()).catch(() => {});
    await writeSetting(settings, 'Last result', `${reason}: ${mode}, sent ${sent}${failed ? `, failed ${failed}` : ''}. ${message}`.slice(0, 250)).catch(() => {});
    await writeSetting(settings, 'Lock until', '').catch(() => {});
  }
}

// Marks the person as submitted, matched by their personal invite link or by email.
export async function markSubmitted({ invite, emails, ref }) {
  const rows = (await sheet.fetch(TABS.recipients)).map(norm);
  const lc = (emails || []).map(e => String(e).toLowerCase());
  const hits = rows.filter(r => (invite && r.invite === invite) || (r.email && lc.includes(r.email)));
  for (const r of hits.filter(r => r.status !== 'Submitted')) {
    await sheet.updateRow(TABS.recipients, r.row, { Status: 'Submitted', 'Submitted at': stamp(), Reference: ref });
  }
  return hits.length;
}
