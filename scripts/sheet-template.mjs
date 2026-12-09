// Writes setup/Stellarres e-Invoicing sheet.xlsx: every tab with its header row, ready to import into Zoho Sheet.
// Run again after changing questions in lib/schema.js, then add any new columns to the live sheet by hand.
import ExcelJS from 'exceljs';
import { TABS, RECIPIENT_COLUMNS, SETTINGS_COLUMNS, DEFAULT_SETTINGS, SUBMISSION_COLUMNS, PEOPLE_COLUMNS, LOG_COLUMNS } from '../lib/sheet.js';

const wb = new ExcelJS.Workbook();
wb.creator = 'Stellarres e-Invoicing form';
const add = (name, cols, rows = [], widths = {}) => {
  const ws = wb.addWorksheet(name, { views: [{ state: 'frozen', ySplit: 1 }] });
  ws.addRow(cols);
  rows.forEach(r => ws.addRow(r));
  const head = ws.getRow(1);
  head.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  head.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF00515C' } };
  cols.forEach((c, i) => { ws.getColumn(i + 1).width = widths[c] || Math.min(40, Math.max(14, c.length + 4)); });
  // Every cell as text, so Zoho Sheet does not turn invite IDs, TRNs or times into numbers or dates.
  cols.forEach((c, i) => { ws.getColumn(i + 1).numFmt = '@'; });
};
add(TABS.recipients, RECIPIENT_COLUMNS, [], { Company: 34, 'Contact name': 24, Email: 32, Note: 40 });
add(TABS.settings, SETTINGS_COLUMNS, DEFAULT_SETTINGS, { Setting: 26, Value: 34, Notes: 90 });
add(TABS.submissions, SUBMISSION_COLUMNS());
add(TABS.people, PEOPLE_COLUMNS());
add(TABS.log, LOG_COLUMNS, [], { Detail: 60 });
await wb.xlsx.writeFile('setup/Stellarres e-Invoicing sheet.xlsx');
console.log('wrote setup/Stellarres e-Invoicing sheet.xlsx');
