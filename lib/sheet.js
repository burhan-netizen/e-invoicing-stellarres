// The Google Sheet: tab names, column headers, and the helpers that read and write them.
// Tabs and columns are made automatically when someone signs in to the admin page (ensureTabs).
import { SECTIONS, GROUPS } from './schema.js';
import { sheet } from './google.js';

export const TABS = { recipients: 'Recipients', settings: 'Settings', submissions: 'Submissions', people: 'People', log: 'Send log' };

export const RECIPIENT_COLUMNS = ['Company', 'Contact name', 'Email', 'Type', 'Invite ID', 'Status', 'Invited at', 'Reminders sent', 'Last reminder at', 'Submitted at', 'Reference', 'Note'];
export const SETTINGS_COLUMNS = ['Setting', 'Value', 'Notes'];
export const DEFAULT_SETTINGS = [
  ['Sending', 'Off', 'Off, Invitations or Reminders. Changed from the admin page.'],
  ['Batch size', '10', 'Emails per run. Runs happen every 15 minutes. Keep it at 10 or less: Zoho Mail limits how many emails go out per hour.'],
  ['Days between reminders', '3', 'A reminder goes only to people who were last emailed at least this many days ago.'],
  ['Deadline', '', 'Shown in the emails, for example 31 January 2027. Leave empty to leave it out.'],
  ['Sign-off', 'Accounts Team, Stellarres LLC FZ', 'Name at the end of the emails.'],
  ['Last run', '', 'Filled in automatically.'],
  ['Last result', '', 'Filled in automatically.'],
  ['Lock until', '', 'Filled in automatically while a batch is sending. Clear it if sending is stuck.'],
];
export const LOG_COLUMNS = ['Time (UAE)', 'Type', 'Email', 'Company', 'Result', 'Detail'];

const scalarLabels = () => {
  const out = [];
  for (const s of SECTIONS) for (const f of s.fields) {
    if (['group', 'docs', 'signature'].includes(f.type)) continue;
    if (!out.includes(f.label)) out.push(f.label);
  }
  return out;
};
export const SUBMISSION_COLUMNS = () => [
  'Reference', 'Submitted at (UAE)', 'Invite ID',
  ...scalarLabels(),
  ...GROUPS().map(g => g.label),
  'Documents', 'Full submission PDF', 'Documents folder', 'Declaration accepted', 'Signed',
];
export const PEOPLE_COLUMNS = () => {
  const out = ['Reference', 'Company', 'Type', 'No.'];
  for (const g of GROUPS()) for (const f of g.fields) if (!out.includes(f.label)) out.push(f.label);
  return out;
};

// Makes any missing tab or column. Default settings are only written when the Settings tab is new.
export const ensureTabs = () => sheet.ensure([
  { name: TABS.recipients, columns: RECIPIENT_COLUMNS },
  { name: TABS.settings, columns: SETTINGS_COLUMNS, rows: DEFAULT_SETTINGS.map(r => Object.fromEntries(SETTINGS_COLUMNS.map((c, i) => [c, r[i]]))) },
  { name: TABS.submissions, columns: SUBMISSION_COLUMNS() },
  { name: TABS.people, columns: PEOPLE_COLUMNS() },
  { name: TABS.log, columns: LOG_COLUMNS },
]);

export const uaeNow = (d = new Date()) => d.toLocaleString('en-GB', { timeZone: 'Asia/Dubai', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
// Times written to the Recipients tab end in "UAE" so Google Sheets keeps them as text instead of converting them to dates.
export const stamp = (d = new Date()) => `${uaeNow(d)} UAE`;
// The sheet shows times in UAE time ("09 Dec 2026, 14:30"); this reads them back for reminder timing.
export function parseUae(s) {
  const m = /^(\d{1,2}) (\w{3}) (\d{4}),? (\d{1,2}):(\d{2})/.exec(String(s || '').trim());
  if (!m) return null;
  const mon = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].indexOf(m[2]);
  if (mon < 0) return null;
  return new Date(Date.UTC(+m[3], mon, +m[1], +m[4] - 4, +m[5])); // UAE is UTC+4 all year
}

export async function readSettings() {
  const rows = await sheet.fetch(TABS.settings);
  const map = {}, rowOf = {};
  for (const r of rows) { const k = String(r.Setting || '').trim(); if (k) { map[k] = String(r.Value ?? '').trim(); rowOf[k] = r.row_index; } }
  return { map, rowOf };
}
export async function writeSetting(settings, name, value) {
  const row = settings.rowOf[name];
  if (row) await sheet.updateRow(TABS.settings, row, { Value: value });
  else await sheet.add(TABS.settings, { Setting: name, Value: value });
  settings.map[name] = value;
}

export async function log(rows) {
  const list = [].concat(rows).filter(Boolean).map(r => ({ 'Time (UAE)': uaeNow(), ...r }));
  if (!list.length) return;
  try { await sheet.add(TABS.log, list); } catch (e) { console.error('Send log failed', e.message); }
}
