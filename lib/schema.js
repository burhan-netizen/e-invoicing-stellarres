// Single source of truth for what the server accepts, and for the rows in the email, PDF and Google Sheet.
// The browser form (src/app.js) follows the same rules as Stellarres' customer form: questions marked * are required;
// P.O. Box, IOR number, the Ultimate Beneficial Owner section and the trade references are optional.
//
// Labels are also the Google Sheet column headers (see lib/sheet.js). Changing a label means renaming that column too.

export const MAX_FILE_MB = 10;
export const FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
export const MAX_PEOPLE = 30;

const YES_NO = ['Yes', 'No'];
const YES_NO_PROGRESS = ['Yes', 'No', 'In progress'];
const STATE_COUNTRIES = ['India', 'United States'];

const yes = (v, k) => v[k] === 'Yes';
const freeZone = v => yes(v, 'freeZone');
const resident = (v, it) => !(it && it.nonResident);

const EID_RE = /^784-\d{4}-\d{7}-\d$/;

const contactFields = () => [
  { name: 'fullName', label: 'Full name', type: 'text', required: true },
  { name: 'position', label: 'Position', type: 'text', required: true },
  { name: 'nationality', label: 'Nationality', type: 'text', required: true },
  { name: 'mobile', label: 'Mobile number', type: 'phone', kind: 'mob', required: true },
  { name: 'contactNo', label: 'Contact number', type: 'phone', kind: 'any', required: true },
  { name: 'email', label: 'Email address', type: 'email', required: true },
];

const credit = (v, it) => !!it && it.terms === 'Credit';
const tradeFields = limitLabel => [
  { name: 'company', label: 'Company name', type: 'text', required: true },
  { name: 'contactName', label: 'Contact person full name', type: 'text' },
  { name: 'position', label: 'Position', type: 'text' },
  { name: 'mobile', label: 'Mobile number', type: 'phone', kind: 'mob' },
  { name: 'contactNo', label: 'Contact number', type: 'phone', kind: 'any' },
  { name: 'email', label: 'Email address', type: 'email' },
  { name: 'terms', label: 'Terms', type: 'choice', options: ['Cash', 'Credit'] },
  { name: 'creditLimit', label: limitLabel, type: 'money', showIf: credit },
  { name: 'creditDays', label: 'Credit days', type: 'number', showIf: credit },
];

const personFields = ({ nameLabel, roleName, roleLabel, phoneLabel, withShare, withDob }) => [
  { name: 'fullName', label: nameLabel, type: 'text', required: true },
  ...(withShare ? [{ name: 'share', label: '% of share', type: 'percent', required: true }] : []),
  { name: roleName, label: roleLabel, type: 'text', required: true },
  { name: 'nationality', label: 'Nationality', type: 'text', required: true },
  ...(withDob ? [{ name: 'dob', label: 'Date of birth', type: 'date', required: true }] : []),
  { name: 'nonResident', label: 'Not a UAE resident', type: 'checkbox' },
  { name: 'eid', label: 'Emirates ID number', type: 'eid', required: true, showIf: resident },
  { name: 'eidExpiry', label: 'Emirates ID expiry date', type: 'date', required: true, showIf: resident },
  { name: 'passportNo', label: 'Passport number', type: 'text', required: true },
  { name: 'passportExpiry', label: 'Passport expiry date', type: 'date', required: true },
  { name: 'phone', label: phoneLabel, type: 'phone', kind: 'mob', required: true },
  { name: 'email', label: 'Direct email address', type: 'email', required: true },
];

const shareCheck = items => {
  const total = items.reduce((a, it) => a + (parseFloat(it.share) || 0), 0);
  return Math.abs(total - 100) < 0.01 ? '' : `The shares add up to ${+total.toFixed(2)}%. They need to total 100%.`;
};

export const SECTIONS = [
  {
    id: 'company',
    title: 'Company information',
    fields: [
      { name: 'legalName', label: 'Company legal name', type: 'text', required: true },
      { name: 'tradeLicenceNo', label: 'Trade licence number', type: 'text', required: true },
      { name: 'entityType', label: 'Entity type', type: 'text', required: true },
      { name: 'establishmentDate', label: 'Company incorporation date', type: 'date', required: true },
      { name: 'tradeLicenceExpiry', label: 'Trade licence expiry date', type: 'date', required: true },
      { name: 'address', label: 'Registered business address', type: 'text', required: true },
      { name: 'poBox', label: 'P.O. Box', type: 'text' },
      { name: 'country', label: 'Country', type: 'text', required: true },
      { name: 'state', label: 'State / Province', type: 'text', required: v => STATE_COUNTRIES.includes(v.country), showIf: v => !!v.state || STATE_COUNTRIES.includes(v.country) },
      { name: 'city', label: 'City', type: 'text', required: true },
      { name: 'emirate', label: 'Emirate', type: 'text', showIf: v => v.country === 'United Arab Emirates' },
      { name: 'postalCode', label: 'Postal code', type: 'text', required: v => STATE_COUNTRIES.includes(v.country), showIf: v => !!v.postalCode || STATE_COUNTRIES.includes(v.country) },
      { name: 'landline', label: 'Landline number', type: 'phone', kind: 'land', required: true },
      { name: 'mobile', label: 'Mobile number', type: 'phone', kind: 'mob', required: true },
      { name: 'freeZone', label: 'Is your entity or branch incorporated in a Free Trade Zone?', type: 'choice', options: YES_NO, required: true },
      { name: 'freeZoneEntityName', label: 'Free zone entity / branch name', type: 'text', required: true, showIf: freeZone },
      { name: 'freeZoneCountry', label: 'Free zone country', type: 'text', required: true, showIf: freeZone },
      { name: 'freeZoneCity', label: 'Free zone city', type: 'text', required: true, showIf: freeZone },
      { name: 'freeZoneUae', label: 'Free Zone', type: 'text', required: true, showIf: freeZone },
      { name: 'contactName', label: 'Primary contact person name', type: 'text' },
      { name: 'designation', label: 'Designation', type: 'text' },
      { name: 'companyEmail', label: 'Official email address', type: 'email' },
    ],
  },
  {
    id: 'tax',
    title: 'VAT & Tax information',
    fields: [
      { name: 'vatRegistered', label: 'Are you registered for UAE VAT?', type: 'choice', options: ['Yes', 'No', 'NA'], required: true },
      { name: 'trn', label: 'UAE VAT Tax Registration Number (TRN)', type: 'text', required: true, showIf: v => yes(v, 'vatRegistered'),
        validate: x => (/^\d{15}$/.test(x) ? '' : 'The TRN should be exactly 15 digits.') },
      { name: 'tin', label: 'Tax Identification Number (TIN)', type: 'text', required: true },
      { name: 'ctNumber', label: 'Corporate Tax number', type: 'text', required: true },
      { name: 'vatGroup', label: 'Are you registered for a VAT tax group?', type: 'choice', options: YES_NO, required: true },
      { name: 'vatGroupName', label: 'VAT group company name', type: 'text', required: true, showIf: v => yes(v, 'vatGroup') },
      { name: 'iorNumber', label: 'Importer of Record (IOR) number', type: 'text' },
      { name: 'phase', label: 'Applicable e-Invoicing phase', type: 'choice', options: ['Phase 1', 'Phase 2', 'Phase 3'], required: true },
      { name: 'aspAppointed', label: 'Have you appointed an Accredited Service Provider (ASP)?', type: 'choice', options: YES_NO_PROGRESS, required: true },
      { name: 'aspName', label: 'Name of your Accredited Service Provider', type: 'text', required: true,
        showIf: v => v.aspAppointed === 'Yes' || v.aspAppointed === 'In progress' },
      { name: 'peppol', label: 'Do you have a Peppol ID?', type: 'choice', options: YES_NO_PROGRESS, required: true },
      { name: 'peppolId', label: 'Your Peppol ID', type: 'text', required: true, showIf: v => yes(v, 'peppol') },
      { name: 'implDate', label: 'Expected e-Invoicing implementation date', type: 'date', required: true },
    ],
  },
  {
    id: 'owners',
    title: "Owners / Partners' details",
    fields: [{ name: 'owners', type: 'group', label: "Owners / Partners' details", itemLabel: 'Owner / Partner', min: 1, validateGroup: shareCheck,
      fields: personFields({ nameLabel: 'Shareholder / partner name', roleName: 'role', roleLabel: 'Designation / role', phoneLabel: 'Direct mobile number', withShare: true, withDob: true }) }],
  },
  {
    id: 'ubo',
    title: 'Ultimate Beneficial Owner(s)',
    // Optional section: only the name is needed for each person that is added.
    fields: [{ name: 'ubo', type: 'group', label: 'Ultimate Beneficial Owner(s)', itemLabel: 'Beneficial Owner', min: 0, optional: true,
      fields: personFields({ nameLabel: 'Shareholder / partner name', roleName: 'role', roleLabel: 'Designation / role', phoneLabel: 'Direct mobile number', withShare: true, withDob: true })
        .map(f => ({ ...f, required: f.name === 'fullName' })) }],
  },
  {
    id: 'signatories',
    title: 'Authorised signatory details',
    fields: [{ name: 'signatories', type: 'group', label: 'Authorised signatory details', itemLabel: 'Authorised signatory', min: 1,
      fields: [
        { name: 'sameAsOwner', label: 'Same person as', type: 'text' },
        ...personFields({ nameLabel: 'Full name', roleName: 'designation', roleLabel: 'Designation', phoneLabel: 'Direct contact number' }),
      ] }],
  },
  {
    id: 'accounts',
    title: 'Account payable & receivable department',
    fields: [{ name: 'accountDept', type: 'group', label: 'Account department contacts', itemLabel: 'Accounts contact', min: 1,
      fields: [
        { name: 'fullName', label: 'Full name', type: 'text', required: true },
        { name: 'designation', label: 'Designation', type: 'text', required: true },
        { name: 'responsibility', label: 'Responsibility', type: 'text', required: true },
        { name: 'nationality', label: 'Nationality', type: 'text', required: true },
        { name: 'phone', label: 'Contact number', type: 'phone', kind: 'mob', required: true },
        { name: 'email', label: 'Email address', type: 'email', required: true },
      ] }],
  },
  {
    id: 'contacts',
    title: 'Key contacts',
    fields: [
      { name: 'mainContacts', type: 'group', label: 'Main contact person(s)', itemLabel: 'Main contact person', min: 1, fields: contactFields() },
      { name: 'purchasing', type: 'group', label: 'Authorised purchasing officer(s)', itemLabel: 'Purchasing officer', min: 1, fields: contactFields() },
      { name: 'warehouse', type: 'group', label: 'Authorised warehouse person(s)', itemLabel: 'Warehouse person', min: 1, fields: contactFields() },
    ],
  },
  {
    id: 'trade',
    title: 'Business information & trade references',
    fields: [
      { name: 'annualSales', label: 'Average annual sales (AED)', type: 'money', required: true },
      { name: 'suppliers', type: 'group', label: 'Trade reference: top suppliers', itemLabel: 'Supplier', min: 0, max: 5, optional: true, fields: tradeFields('Approved credit limit (AED)') },
      { name: 'customers', type: 'group', label: 'Trade reference: top customers', itemLabel: 'Customer', min: 0, max: 5, optional: true, fields: tradeFields('Credit limit (AED)') },
    ],
  },
  {
    id: 'documents',
    title: 'Supporting documents',
    fields: [{ name: 'docs', type: 'docs' }],
  },
  {
    id: 'declaration',
    title: 'Declaration',
    fields: [
      { name: 'filledByName', label: 'Form filled by', type: 'text', required: true },
      { name: 'filledByPosition', label: 'Form filled by: position', type: 'text', required: true },
      { name: 'filledByPhone', label: 'Form filled by: contact number', type: 'phone', kind: 'mob', required: true },
      { name: 'filledByEmail', label: 'Form filled by: email', type: 'email', required: true },
      { name: 'signature', label: 'Signature', type: 'signature', required: true },
    ],
  },
];

// ---------------------------------------------------------------- documents

// Each person is asked for documents once, even if they appear in more than one section
// (same name, or same passport number). Owners come first, then signatories, then beneficial owners.
const PERSON_SETS = [['owners', true], ['signatories', true], ['ubo', false]];
const normName = s => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
const normPp = s => String(s || '').trim().toLowerCase();

export function docSlots(values) {
  const slots = [];
  const company = 'Company documents';
  slots.push({ key: 'tradeLicenceFile', group: company, label: 'Trade licence copy', required: true });
  if (values.vatRegistered === 'Yes') slots.push({ key: 'vatCertFile', group: company, label: 'VAT registration certificate', required: true });
  slots.push({ key: 'ctCertFile', group: company, label: 'Corporate Tax certificate', required: true, allowNA: true, naLabel: 'Not applicable / not registered yet' });
  slots.push({ key: 'ejariFile', group: company, label: 'Ejari / tenancy contract copy', required: true, allowNA: true, naLabel: 'Not applicable (no UAE office)' });
  slots.push({ key: 'auditFile', group: company, label: 'Audit reports: last 3 years', required: true });
  const seen = [];
  for (const [name, required] of PERSON_SETS) {
    const g = GROUPS().find(x => x.name === name);
    groupItems(values, g).forEach((it, i) => {
      const n = normName(it.fullName), pp = normPp(it.passportNo);
      if (!n) return;
      if (seen.some(s => (s.pp && s.pp === pp) || s.n === n)) return;
      seen.push({ n, pp });
      const group = `${g.itemLabel} ${i + 1}: ${String(it.fullName).trim()}`;
      slots.push({ key: `${name}.${i}.passport`, group, label: 'Passport copy', required });
      if (!it.nonResident) {
        slots.push({ key: `${name}.${i}.visa`, group, label: 'UAE visa copy', required });
        slots.push({ key: `${name}.${i}.eid`, group, label: 'Emirates ID (both sides)', required });
      }
    });
  }
  return slots.map(s => ({ max: 10, ...s }));
}

// doc = { files: [...], na }
export function checkDoc(slot, doc) {
  const count = doc && Array.isArray(doc.files) ? doc.files.length : 0;
  if (count) return '';
  if (slot.allowNA && doc && doc.na) return '';
  return slot.required ? 'Please attach this document.' : '';
}

export const DECLARATION =
  'I hereby confirm that the information provided in this form is true, accurate and complete to the best of my knowledge. ' +
  'I agree to notify your company of any changes to the above information, including changes to VAT registration details, ' +
  'company information and e-Invoicing arrangements.';

// ---------------------------------------------------------------- checks

export const isShown = (f, v, it) => !f.showIf || f.showIf(v, it);
export const isRequired = (f, v) => (typeof f.required === 'function' ? f.required(v) : !!f.required);
export const groupItems = (values, g) => (Array.isArray(values[g.name]) ? values[g.name] : []);
export const GROUPS = () => SECTIONS.flatMap(s => s.fields.filter(f => f.type === 'group'));

const digits = s => String(s || '').replace(/\D/g, '');
export function phoneProblem(p, kind) {
  const d = digits(p && p.number);
  if (!d) return '';
  if (digits(p.dial) === '971') {
    if (kind === 'land') return d.length === 8 ? '' : 'UAE landline numbers need 8 digits after +971.';
    if (kind === 'any') return d.length === 8 || d.length === 9 ? '' : 'UAE numbers need 8 digits (landline) or 9 digits (mobile) after +971.';
    return d.length === 9 ? '' : 'UAE mobile numbers need 9 digits after +971.';
  }
  return d.length >= 6 && d.length <= 14 ? '' : 'Please enter a valid phone number.';
}

function checkField(f, val, ctx) {
  if (f.type === 'checkbox') return '';
  const empty = f.type === 'phone' ? !digits(val && val.number) : !String(val ?? '').trim();
  if (empty) return isRequired(f, ctx) ? 'This field is required.' : '';
  const s = String(val).trim();
  if (f.type === 'choice' && !f.options.includes(s)) return 'Please choose an option from the list.';
  if (f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return 'Please enter a valid email address.';
  if (f.type === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(s)) return 'Please enter a valid date.';
  if (f.type === 'percent') { const n = parseFloat(s); if (!(n > 0 && n <= 100)) return 'Enter a percentage between 0 and 100.'; }
  if ((f.type === 'money' || f.type === 'number') && !(/^\d+(\.\d+)?$/.test(s) && parseFloat(s) < 1e15)) return 'Please enter a number.';
  if (f.type === 'eid' && !EID_RE.test(s)) return 'Use the format 784-0000-0000000-0.';
  if (f.type === 'phone') return phoneProblem(val, f.kind);
  if (f.type === 'signature' && !/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(s)) return 'Please sign the form.';
  if (f.validate) return f.validate(s) || '';
  return '';
}

// Returns { key: message } for the whole form. Keys inside groups look like owners.0.fullName.
export function validate(values) {
  const errors = {};
  for (const s of SECTIONS) {
    for (const f of s.fields) {
      if (!isShown(f, values)) continue;
      if (f.type === 'group') {
        const items = groupItems(values, f);
        if (items.length < (f.min || 0)) { errors[f.name] = `Please add at least ${f.min} ${f.itemLabel.toLowerCase()}.`; continue; }
        if (f.max && items.length > f.max) { errors[f.name] = `Please add no more than ${f.max} ${f.itemLabel.toLowerCase()} entries.`; continue; }
        items.forEach((it, i) => f.fields.forEach(sf => {
          if (!isShown(sf, values, it)) return;
          const m = checkField(sf, it[sf.name], values);
          if (m) errors[`${f.name}.${i}.${sf.name}`] = m;
        }));
        if (f.validateGroup && items.length) { const m = f.validateGroup(items); if (m) errors[f.name] = m; }
        continue;
      }
      if (f.type === 'docs') {
        for (const slot of docSlots(values)) { const m = checkDoc(slot, (values.docs || {})[slot.key]); if (m) errors[`docs.${slot.key}`] = m; }
        continue;
      }
      const m = checkField(f, values[f.name], values);
      if (m) errors[f.name] = m;
    }
  }
  if (values.declaration !== true) errors.declaration = 'Please confirm the declaration.';
  return errors;
}

// ---------------------------------------------------------------- display

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const formatDate = iso => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso); return m ? `${+m[3]} ${MONTHS[+m[2] - 1]} ${m[1]}` : iso; };

export function displayValue(f, v) {
  if (v == null || v === '') return '';
  if (f.type === 'phone') return digits(v.number) ? `+${digits(v.dial)} ${String(v.number).trim()}` : '';
  if (f.type === 'date') return formatDate(v);
  if (f.type === 'percent') return `${+parseFloat(v).toFixed(2)}%`;
  if (f.type === 'money') return `AED ${Number(v).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
  if (f.type === 'checkbox') return v ? 'Yes' : 'No';
  if (f.type === 'signature') return v ? 'Signed' : '';
  return String(v);
}

const personLines = (g, values, it) => g.fields.filter(sf => isShown(sf, values, it)).map(sf => {
  if (sf.type === 'checkbox') return `UAE resident: ${it[sf.name] ? 'No' : 'Yes'}`;
  if (sf.name === 'sameAsOwner') return it.sameAsOwner ? `Same person as ${it.sameAsOwner}` : '';
  return `${sf.label}: ${displayValue(sf, it[sf.name]) || 'Not provided'}`;
}).filter(Boolean);

// Flat list of rows for email, PDF and review. Each person in a group becomes one row with one line per answer.
export function summaryRows(values) {
  const rows = [];
  for (const s of SECTIONS) {
    for (const f of s.fields) {
      if (!isShown(f, values) || f.type === 'docs' || f.type === 'signature') continue;
      if (f.type === 'group') {
        const items = groupItems(values, f);
        if (!items.length) rows.push({ section: s.title, name: f.name, group: f.name, label: f.label, value: f.optional ? 'None provided' : '' });
        items.forEach((it, i) => rows.push({ section: s.title, name: `${f.name}.${i}`, group: f.name, label: `${f.itemLabel} ${i + 1}`, value: personLines(f, values, it).join('\n') }));
        continue;
      }
      rows.push({ section: s.title, name: f.name, label: f.label, value: displayValue(f, values[f.name]) });
    }
  }
  return rows;
}

// Compact text per person for a spreadsheet cell, and one record per person for the People tab.
export function peopleRecords(values) {
  const cells = {}, people = [];
  for (const g of GROUPS()) {
    const items = groupItems(values, g);
    cells[g.label] = items.map(it => g.fields.filter(sf => sf.type !== 'checkbox' && isShown(sf, values, it))
      .map(sf => displayValue(sf, it[sf.name])).filter(Boolean).join(', ')).join('\n');
    items.forEach((it, i) => {
      const rec = { Type: g.itemLabel, 'No.': i + 1 };
      g.fields.forEach(sf => { rec[sf.label] = isShown(sf, values, it) ? displayValue(sf, it[sf.name]) : ''; });
      people.push(rec);
    });
  }
  return { cells, people };
}

// One row per document slot for review, email and PDF.
export function docRows(values) {
  return docSlots(values).map(slot => {
    const d = (values.docs || {})[slot.key] || {};
    const names = (d.files || []).map(f => f.name || 'Attached');
    return { ...slot, value: names.length ? names.join(', ') : d.na ? `Not applicable: ${slot.naLabel || ''}` : '' };
  });
}
