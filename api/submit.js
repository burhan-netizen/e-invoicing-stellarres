import { SECTIONS, GROUPS, MAX_PEOPLE, validate, summaryRows, peopleRecords, docSlots } from '../lib/schema.js';
import { buildInternalPdf, buildSubmissionPdf } from '../lib/pdf.js';
import { readFile, uploadFile, renameFolder, trashFile, sheet, fileLink, folderLink } from '../lib/google.js';
import { sendMail } from '../lib/zoho.js';
import { readTicket } from '../lib/ticket.js';
import { submissionEmail, esc, COMPANY, FORM_NAME } from '../lib/email.js';
import { TABS } from '../lib/sheet.js';
import { markSubmitted } from '../lib/sender.js';

const FILE_ID = /^[A-Za-z0-9_-]{10,80}$/;
const safeFile = s => String(s).replace(/\s*:\s*/g, ' - ').replace(/\//g, '-').replace(/[\\*?"<>|#%]+/g, '').replace(/\s+/g, ' ').trim().slice(0, 150);

function makeRef() {
  const ymd = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `SR-CUS-${ymd}-${rand}`;
}
const uaeTime = iso => new Date(iso).toLocaleString('en-GB', { timeZone: 'Asia/Dubai', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

async function mapLimit(items, limit, fn) {
  const out = new Array(items.length); let i = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k], k); } }));
  return out;
}

// Zoho Mail attachments: keep the email well under the size Zoho accepts. Bigger PDFs are shared as a Google Drive link.
const ATTACH_LIMIT = 15 * 1024 * 1024;

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });
  const { values: raw = {}, files = [], hp, invite } = req.body || {};
  if (hp) return res.status(200).json({ ok: true, ref: makeRef() }); // bot honeypot
  const ticket = readTicket(req);
  if (!ticket) return res.status(401).json({ ok: false, error: 'This session has expired. Please reload the page and submit again.' });

  // Server-side validation mirrors the browser. Documents are judged only by what was actually uploaded.
  const uploads = (Array.isArray(files) ? files : []).filter(f => f && typeof f.field === 'string');
  for (const up of uploads) {
    if (!Array.isArray(up.ids) || !up.ids.length || up.ids.length > 4 || !up.ids.every(id => FILE_ID.test(String(id)))) return res.status(400).json({ ok: false, error: 'Invalid document reference.' });
  }
  const values = { ...raw };
  for (const g of GROUPS()) values[g.name] = (Array.isArray(raw[g.name]) ? raw[g.name] : []).filter(x => x && typeof x === 'object').slice(0, g.max || MAX_PEOPLE);
  values.declaration = raw.declaration === true;
  if (String(values.signature || '').length > 800000) return res.status(400).json({ ok: false, error: 'The signature image is too large. Please clear it and sign again.' });
  const rawDocs = raw.docs && typeof raw.docs === 'object' ? raw.docs : {};
  values.docs = {};
  for (const slot of docSlots(values)) {
    const mine = uploads.filter(u => u.field === slot.key).sort((x, y) => (x.n || 0) - (y.n || 0)).slice(0, slot.max || 1);
    const d = rawDocs[slot.key] || {};
    values.docs[slot.key] = { files: mine, na: !!(slot.allowNA && d.na && !mine.length) };
  }
  const errors = validate(values);
  if (Object.keys(errors).length) return res.status(400).json({ ok: false, error: 'Some required details are missing. Please review the form.', errors });

  const ref = makeRef();
  const submittedAt = new Date().toISOString();
  const origin = `https://${req.headers['x-forwarded-host'] || req.headers.host}`;
  const rows = summaryRows(values);
  const legalName = String(values.legalName).trim();
  const val = name => (rows.find(r => r.name === name) || {}).value || '';

  // One entry per document (or per "not applicable" answer), in form order.
  const documents = [];
  for (const slot of docSlots(values)) {
    const d = values.docs[slot.key];
    const label = `${slot.group}: ${slot.label}`;
    if (d.na) { documents.push({ field: slot.key, label, name: `Not applicable: ${slot.naLabel || ''}`, na: true }); continue; }
    if (!d.files.length) { if (!slot.required) documents.push({ field: slot.key, label, name: 'Not provided (optional)', na: true }); continue; }
    for (const [n, up] of d.files.entries()) {
      const contentType = /pdf/.test(up.contentType) ? 'application/pdf' : /png/.test(up.contentType) ? 'image/png' : 'image/jpeg';
      const ext = contentType === 'application/pdf' ? 'pdf' : contentType === 'image/png' ? 'png' : 'jpg';
      const nice = d.files.length > 1 ? `${label} (${n + 1} of ${d.files.length})` : label;
      documents.push({ field: slot.key, label: nice, name: up.name || `${slot.label}.${ext}`, ids: up.ids.map(String), ext, contentType, bytes: null, fileId: null,
        fileName: safeFile(`${nice} - ${String(up.name || slot.label).replace(/\.[^.]+$/, '')}`) + `.${ext}` });
    }
  }

  // Read every document back from Google Drive (they go inside the PDF as annexes). Large files arrive in parts:
  // those are joined into one file in Drive and the parts go to the Drive trash.
  const withFiles = documents.filter(d => d.ids);
  try {
    await mapLimit(withFiles, 4, async d => {
      const parts = [];
      for (const id of d.ids) parts.push(await readFile(ticket.f, id, d.ids.length === 1 ? d.fileName : ''));
      d.bytes = parts.length === 1 ? parts[0] : new Uint8Array(Buffer.concat(parts.map(p => Buffer.from(p))));
      if (d.ids.length === 1) {
        d.fileId = d.ids[0];
      } else {
        d.fileId = await uploadFile(ticket.f, d.fileName, d.bytes, d.contentType);
        await Promise.all(d.ids.map(id => trashFile(ticket.f, id).catch(e => console.error('Trash failed', id, e.message))));
      }
    });
  } catch (e) {
    console.error('Document download failed', e.message);
    return res.status(502).json({ ok: false, error: 'We could not read one of your documents. Please try again.' });
  }

  // PDFs. If the full PDF fails, the email still goes out with the original documents attached.
  const baseName = safeFile(`${legalName} - ${FORM_NAME} - ${ref}`);
  let internal = null, customerPdf = null;
  try { internal = await buildInternalPdf({ ref, submittedAt, values, rows, documents }); } catch (e) { console.error('Internal PDF failed', e); }
  try {
    customerPdf = (await buildSubmissionPdf({ ref, submittedAt, values, rows, documents: documents.map(({ label, name, na }) => ({ label, name, na })), mode: 'supplier' })).bytes;
  } catch (e) { console.error('Customer PDF failed', e); }

  // Name the folder after the company and save the full PDF in it.
  await renameFolder(ticket.f, `${legalName} - ${ref}`).catch(e => console.error('Folder rename failed', e.message));
  let pdfId = null;
  if (internal) pdfId = await uploadFile(ticket.f, `${baseName}.pdf`, internal.bytes, 'application/pdf').catch(e => { console.error('PDF save failed', e.message); return null; });

  const attachments = [];
  const bigPdf = !!internal && internal.bytes.length > ATTACH_LIMIT;
  if (internal && !bigPdf) attachments.push({ name: `${baseName}.pdf`, bytes: internal.bytes });
  // Any document that could not be merged into the PDF (or all of them, if the PDF failed) is attached as is.
  let attachedBytes = internal && !bigPdf ? internal.bytes.length : 0;
  const looseLinks = [];
  documents.forEach((d, i) => {
    const merged = d.na || (internal && internal.documents[i] && !/separately/.test(internal.documents[i].note));
    if (merged || !d.bytes) return;
    if (attachedBytes + d.bytes.length > ATTACH_LIMIT) { looseLinks.push(d); return; }
    attachedBytes += d.bytes.length;
    attachments.push({ name: safeFile(`${legalName} - ${d.label}`) + `.${d.ext}`, bytes: d.bytes });
  });

  const to = (process.env.MAIL_TO || 'accounts@stellarres.com').split(',').map(s => s.trim()).filter(Boolean);
  const facts = [
    ['Reference', ref],
    ['Submitted', `${uaeTime(submittedAt)} (UAE)`],
    ['Registered in', [val('city'), val('emirate') || val('state'), val('country')].filter(Boolean).filter((x, i, a) => a.indexOf(x) === i).join(', ')],
    ['Free Zone', val('freeZoneUae')],
    ['UAE VAT TRN', val('trn') || `Not registered (${val('vatRegistered')})`],
    ['e-Invoicing phase', val('phase')],
    ['Average annual sales', val('annualSales')],
    ['Authorised signatory', (values.signatories || []).map(x => `${x.fullName}, ${x.designation}`).join('; ')],
    ['Main contact', (values.mainContacts || []).map(x => [x.fullName, x.position, x.email].filter(Boolean).join(', ')).join('; ')],
    ['Form filled by', [val('filledByName'), val('filledByPosition'), val('filledByEmail')].filter(Boolean).join(', ')],
    ['Documents', `${documents.filter(d => !d.na).length} files${documents.some(d => d.na) ? `, ${documents.filter(d => d.na).length} not applicable or not provided` : ''}`],
  ];
  const openFolder = `<a href="${folderLink(ticket.f)}">open the Google Drive folder</a>`;
  const note = (bigPdf && pdfId
    ? `The full submission PDF is too large for email, so it is saved in Google Drive: <a href="${fileLink(pdfId)}">${esc(baseName)}.pdf</a>.`
    : bigPdf
      ? 'The full submission PDF is too large for email and could not be saved this time. Every answer is in the Google Sheet.'
    : internal
      ? `The full submission is attached as one PDF: <b>${esc(baseName)}.pdf</b>, with every answer, the signed declaration and the documents as annexes.`
      : 'The documents are attached. The summary PDF could not be made this time, so please refer to the details above.')
    + ` The original documents are in Google Drive: ${openFolder}.`
    + (looseLinks.length ? `<br><br>Documents too large to attach: ${looseLinks.map(d => `<a href="${fileLink(d.fileId)}">${esc(d.label)}</a>`).join(', ')}` : '');

  // The customer's copy goes to whoever filled in the form, or the company email if that is all there is.
  const copyTo = [values.filledByEmail, values.companyEmail].map(x => String(x || '').trim()).find(Boolean) || '';
  try {
    await sendMail({
      to, origin, attachments,
      subject: `${legalName} | ${FORM_NAME} (${ref})`,
      html: submissionEmail({ eyebrow: 'New customer submission', title: legalName, facts, note,
        intro: `A customer has completed the ${esc(FORM_NAME)}. The key details are below. Reply to the customer at <a href="mailto:${esc(copyTo)}">${esc(copyTo)}</a>.` }),
    });
  } catch (e) {
    console.error('Notification email failed', e.message);
    return res.status(502).json({ ok: false, error: 'We could not send your submission right now. Please try again in a minute.' });
  }
  if (copyTo && process.env.SEND_CUSTOMER_COPY !== 'false') {
    await sendMail({
      to: copyTo, origin,
      subject: `Your ${FORM_NAME} has been received (${ref})`,
      html: submissionEmail({ eyebrow: 'Submission received', title: 'Thank you, we have received your details',
        intro: `Dear ${esc(values.filledByName)}, thank you for completing the ${esc(FORM_NAME)} for <b>${esc(legalName)}</b>. Our team will review the information and update your customer record.`,
        facts: [['Reference', ref], ['Submitted', `${uaeTime(submittedAt)} (UAE)`], ['Company', legalName]],
        note: customerPdf ? 'A copy of your answers is attached as a PDF for your records. If anything changes, please reply to this email.' : 'If anything changes, please reply to this email.' }),
      attachments: customerPdf ? [{ name: `${baseName}.pdf`, bytes: customerPdf }] : [],
    }).catch(e => console.error('Customer copy failed', e.message));
  }

  // Google Sheet: one row per submission, one row per person, and the invitation marked as submitted.
  const record = { Reference: ref, 'Submitted at (UAE)': `${uaeTime(submittedAt)} UAE`, 'Invite ID': String(invite || '').replace(/[^A-Za-z0-9-]/g, '').slice(0, 40) };
  for (const s of SECTIONS) for (const f of s.fields) {
    if (['group', 'docs', 'signature'].includes(f.type)) continue;
    const row = rows.find(r => r.name === f.name);
    if (!record[f.label]) record[f.label] = row ? row.value : '';
  }
  const { cells, people } = peopleRecords(values);
  Object.assign(record, cells);
  record.Documents = documents.map(d => `${d.label}: ${d.na ? d.name : fileLink(d.fileId)}`).join('\n');
  record['Full submission PDF'] = pdfId ? fileLink(pdfId) : '';
  record['Documents folder'] = folderLink(ticket.f);
  record['Declaration accepted'] = 'Yes';
  record.Signed = values.signature ? 'Yes (drawn signature in the PDF)' : '';
  try {
    await sheet.add(TABS.submissions, record);
    if (people.length) await sheet.add(TABS.people, people.map(p => ({ Reference: ref, Company: legalName, ...p })));
    await markSubmitted({ invite: record['Invite ID'], emails: [values.filledByEmail, values.companyEmail, ...(values.mainContacts || []).map(c => c.email)].filter(Boolean), ref });
  } catch (e) { console.error('Google Sheet update failed', ref, e.message); }

  console.log('Submission saved and emailed', ref, COMPANY);
  return res.status(200).json({ ok: true, ref, copyTo });
}
