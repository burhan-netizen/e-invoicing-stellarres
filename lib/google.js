// Storage and tracking on Stellarres' Google account: documents in Google Drive, rows in a Google Sheet.
// Everything goes through the Apps Script web app in google-sheet/Code.gs, protected by a shared secret.

const READS = new Set(['file.read', 'sheet.fetch', 'sheet.ensure']); // safe to repeat if Google has a hiccup

export const googleReady = () => !!(process.env.GOOGLE_SCRIPT_URL && process.env.GOOGLE_SCRIPT_SECRET);

async function call(action, args = {}) {
  if (!googleReady()) throw new Error('Google is not connected yet (GOOGLE_SCRIPT_URL, GOOGLE_SCRIPT_SECRET).');
  const body = JSON.stringify({ secret: process.env.GOOGLE_SCRIPT_SECRET, site: String(process.env.SITE_URL || '').replace(/\/+$/, ''), action, args });
  for (let attempt = 1; ; attempt++) {
    let d = null, problem = '';
    try {
      const r = await fetch(process.env.GOOGLE_SCRIPT_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body, signal: AbortSignal.timeout(90000) });
      const text = await r.text();
      try { d = JSON.parse(text); } catch { problem = `unexpected answer (${r.status})`; }
    } catch (e) { problem = e.message; }
    if (d && d.ok) return d.data;
    if (d) throw new Error(`Google ${action} failed: ${d.error}`); // the script answered: repeating will not help
    if (!READS.has(action) || attempt >= 3) throw new Error(`Google ${action} failed: ${problem}`);
    await new Promise(r => setTimeout(r, attempt * 700));
  }
}

// ---------------------------------------------------------------- Google Drive

export const fileLink = id => `https://drive.google.com/file/d/${id}/view`;
export const folderLink = id => `https://drive.google.com/drive/folders/${id}`;
const short = s => String(s).slice(0, 190);

export const createFolder = name => call('folder.create', { name: short(name) });
export const renameFolder = (folder, name) => call('folder.rename', { folder, name: short(name) });
export const uploadFile = (folder, name, bytes, mimeType = 'application/octet-stream') =>
  call('file.upload', { folder, name: short(name), mimeType, base64: Buffer.from(bytes).toString('base64') });
// Reads a document back, and renames it at the same time when a name is given.
export const readFile = async (folder, id, name) => new Uint8Array(Buffer.from(await call('file.read', { folder, id, ...(name ? { name: short(name) } : {}) }), 'base64'));
export const trashFile = (folder, id) => call('file.trash', { folder, id });

// ---------------------------------------------------------------- Google Sheet

// Google Sheets can read text that starts with = + - or @ as a formula. Phone numbers become "(+971) 50 123 4567";
// anything else gets a leading apostrophe, which keeps it as plain text.
const cellText = v => {
  const s = v == null ? '' : String(v);
  return s.split('\n').map(line => (/^\+\d/.test(line) ? line.replace(/^\+(\d+)/, '(+$1)') : /^[=+\-@]/.test(line) ? `'${line}` : line)).join('\n');
};
const cleanRow = row => Object.fromEntries(Object.entries(row).map(([k, v]) => [k, cellText(v)]));

export const sheet = {
  ensure: tabs => call('sheet.ensure', { tabs }),
  fetch: tab => call('sheet.fetch', { tab }), // every row as { header: value, row_index }
  add: (tab, rows) => call('sheet.add', { tab, rows: [].concat(rows).map(cleanRow) }),
  updateRow: (tab, row, data) => call('sheet.update', { tab, row, data: cleanRow(data) }),
};
