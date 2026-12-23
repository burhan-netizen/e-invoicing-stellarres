/**
 * Stellarres LLC FZ | Customer onboarding and UAE e-Invoicing form
 * Storage and tracking: a Google Sheet, plus a private Google Drive folder for the documents.
 * Emails are NOT sent from here. They go out from accounts@stellarres.com through Zoho Mail.
 *
 * Setup (once), signed in as the Google account that will own the documents
 *  1. Create a blank Google Sheet, then Extensions > Apps Script. Paste this file over what is there. Save.
 *  2. Choose "setup" in the toolbar, click Run and allow access.
 *     The execution log then shows the SECRET: copy it into Vercel as GOOGLE_SCRIPT_SECRET.
 *  3. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone. Deploy.
 *     Copy the Web app URL into Vercel as GOOGLE_SCRIPT_URL.
 *  After changing this code: Deploy > Manage deployments > pencil > Version: New version > Deploy.
 *
 * "Anyone" only means the website can reach the script. Every request must carry the secret,
 * and the sheet and the documents stay private to this Google account.
 */

const ROOT_NAME = 'Stellarres e-Invoicing Documents';
const FOLDER_TAG = 'stellarres-submission';
const FILE_TAG = 'stellarres-upload';

function setup() {
  const props = PropertiesService.getScriptProperties();
  props.setProperty('sheet_id', SpreadsheetApp.getActiveSpreadsheet().getId());
  if (!props.getProperty('secret')) props.setProperty('secret', (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''));
  rootFolder();
  // Every 15 minutes: asks the website to send the next batch, only while sending is switched on.
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'sendNextBatch').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('sendNextBatch').timeBased().everyMinutes(15).create();
  console.log('Setup is done. SECRET (for GOOGLE_SCRIPT_SECRET in Vercel): ' + props.getProperty('secret'));
}

/* ------------------------------------------------------------ requests from the website */

function doGet() { return json({ ok: true, message: 'Stellarres e-Invoicing storage is connected.' }); }

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    const props = PropertiesService.getScriptProperties();
    const secret = props.getProperty('secret');
    if (!secret || d.secret !== secret) return json({ ok: false, error: 'unauthorised' });
    if (/^https:\/\//.test(d.site || '') && props.getProperty('site') !== d.site) props.setProperty('site', d.site);
    if (!Object.prototype.hasOwnProperty.call(ACTIONS, d.action)) return json({ ok: false, error: 'unknown action' });
    const run = ACTIONS[d.action];
    // Changes to the sheet are made one at a time, so two submissions never write to the same row.
    const lock = /^sheet\.(add|update|ensure)$/.test(d.action) ? LockService.getScriptLock() : null;
    if (lock) lock.waitLock(30000);
    try {
      const data = run(d.args || {});
      if (lock) SpreadsheetApp.flush();
      return json({ ok: true, data: data === undefined ? null : data });
    } finally { if (lock) lock.releaseLock(); }
  } catch (err) {
    return json({ ok: false, error: String(err && err.message || err) });
  }
}

const ACTIONS = {
  'folder.create': a => {
    const f = rootFolder().createFolder(a.name);
    f.setDescription(FOLDER_TAG);
    return f.getId();
  },
  'folder.rename': a => { ourFolder(a.folder).setName(a.name); },
  'file.upload': a => {
    const f = ourFolder(a.folder).createFile(Utilities.newBlob(Utilities.base64Decode(a.base64), a.mimeType, a.name));
    f.setDescription(FILE_TAG);
    return f.getId();
  },
  // Reads a document back for the PDF. Renames it on the way when a name is given.
  'file.read': a => {
    const f = ourFile(a.folder, a.id);
    const base64 = Utilities.base64Encode(f.getBlob().getBytes());
    if (a.name) f.setName(a.name);
    return base64;
  },
  'file.trash': a => { ourFile(a.folder, a.id).setTrashed(true); },
  'sheet.ensure': a => a.tabs.map(t => ensureTab(t.name, t.columns, t.rows || [])),
  'sheet.fetch': a => fetchRows(a.tab),
  'sheet.add': a => addRows(a.tab, a.rows),
  'sheet.update': a => updateRow(a.tab, a.row, a.data),
};

/* ------------------------------------------------------------ Google Drive */

// The script can only touch folders and files that this form made, never anything else in the account's Drive.
function rootFolder() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('root_id');
  if (id) { try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (err) { /* made again below */ } }
  const f = DriveApp.createFolder(ROOT_NAME);
  props.setProperty('root_id', f.getId());
  return f;
}
function insideOf(item, parentId) {
  const it = item.getParents();
  while (it.hasNext()) if (it.next().getId() === parentId) return true;
  return false;
}
function ourFolder(id) {
  const f = DriveApp.getFolderById(String(id));
  if (f.getDescription() !== FOLDER_TAG || !insideOf(f, rootFolder().getId())) throw new Error('Folder not found');
  return f;
}
function ourFile(folderId, id) {
  const f = DriveApp.getFileById(String(id));
  if (f.getDescription() !== FILE_TAG || !insideOf(f, String(folderId))) throw new Error('File not found');
  return f;
}

/* ------------------------------------------------------------ Google Sheet */

function book() { return SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('sheet_id')); }
function headersOf(sh) {
  return sh.getLastColumn() ? sh.getRange(1, 1, 1, sh.getLastColumn()).getDisplayValues()[0].map(h => h.trim()) : [];
}

// Makes the tab if needed and adds any missing columns at the end. Existing columns and rows are never changed.
function ensureTab(name, columns, rows) {
  const ss = book();
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name, ss.getNumSheets());
  const headers = headersOf(sh);
  const fresh = !headers.length;
  const missing = columns.filter(c => headers.indexOf(c) < 0);
  if (missing.length) {
    const from = headers.length + 1, need = headers.length + missing.length;
    if (sh.getMaxColumns() < need) sh.insertColumnsAfter(sh.getMaxColumns(), need - sh.getMaxColumns());
    // Everything as plain text, so TRNs, phone numbers and times are not turned into numbers or dates.
    sh.getRange(1, from, sh.getMaxRows(), missing.length).setNumberFormat('@');
    sh.getRange(1, from, 1, missing.length).setValues([missing]).setFontWeight('bold').setFontColor('#ffffff').setBackground('#00515C');
    sh.setFrozenRows(1);
    missing.forEach((c, i) => sh.setColumnWidth(from + i, Math.min(300, Math.max(120, c.length * 9))));
  }
  if (fresh && rows.length) addRows(name, rows);
  return name;
}

// Every row as { header: value, row_index }. Empty rows are left out.
function fetchRows(tab) {
  const sh = book().getSheetByName(tab);
  if (!sh || sh.getLastRow() < 2) return [];
  const headers = headersOf(sh);
  return sh.getRange(2, 1, sh.getLastRow() - 1, headers.length).getDisplayValues().map((r, i) => {
    const o = { row_index: i + 2 };
    headers.forEach((h, c) => { if (h) o[h] = r[c]; });
    return o;
  }).filter(o => headers.some(h => h && o[h] !== ''));
}

function addRows(tab, rows) {
  if (!rows.length) return 0;
  const columns = [];
  rows.forEach(r => Object.keys(r).forEach(k => { if (columns.indexOf(k) < 0) columns.push(k); }));
  ensureTab(tab, columns, []);
  const sh = book().getSheetByName(tab);
  const headers = headersOf(sh);
  const values = rows.map(r => headers.map(h => (r[h] == null ? '' : String(r[h]))));
  const start = sh.getLastRow() + 1, end = start + values.length - 1;
  if (sh.getMaxRows() < end) sh.insertRowsAfter(sh.getMaxRows(), end - sh.getMaxRows());
  sh.getRange(start, 1, values.length, headers.length).setNumberFormat('@').setValues(values);
  return values.length;
}

function updateRow(tab, row, data) {
  const sh = book().getSheetByName(tab);
  if (!sh || !(row >= 2) || row > sh.getLastRow()) throw new Error('Row not found');
  const headers = headersOf(sh);
  Object.keys(data).forEach(k => {
    const c = headers.indexOf(k);
    if (c < 0) throw new Error('Column not found: ' + k);
    sh.getRange(row, c + 1).setNumberFormat('@').setValue(String(data[k] == null ? '' : data[k]));
  });
}

/* ------------------------------------------------------------ sending schedule */

// Runs every 15 minutes. Does nothing unless invitations or reminders were started on the admin page.
function sendNextBatch() {
  const props = PropertiesService.getScriptProperties();
  const site = props.getProperty('site');
  if (!site) return;
  const sending = fetchRows('Settings').filter(r => r.Setting === 'Sending')[0];
  if (!sending || ['Invitations', 'Reminders'].indexOf(sending.Value) < 0) return;
  const r = UrlFetchApp.fetch(site + '/api/cron', {
    method: 'post', headers: { Authorization: 'Bearer ' + props.getProperty('secret') }, muteHttpExceptions: true,
  });
  console.log(r.getResponseCode() + ' ' + r.getContentText().slice(0, 500));
}

function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
