// Phone number rules shared by the browser and the server: the number of digits follows the country code.
import { PHONE } from './phone-lengths.js';

const digits = s => String(s || '').replace(/\D/g, '');
// kind: 'land', 'mob' or 'any'
export function phoneLengths(dial, kind) {
  const p = PHONE[digits(dial)];
  if (!p) return null;
  return kind === 'land' ? p[0] : kind === 'mob' ? p[1] : [...new Set([...p[0], ...p[1]])].sort((a, b) => a - b);
}
export const keepsZero = dial => !!(PHONE[digits(dial)] || [])[2];
// "8", "8 or 9", "6 to 12"
export const lengthText = l => (l.length === 1 ? `${l[0]}` : l.length === 2 ? `${l[0]} or ${l[1]}` : `${l[0]} to ${l[l.length - 1]}`);

export function phoneProblem(p, kind) {
  const d = digits(p && p.number), dial = digits(p && p.dial);
  if (!d) return '';
  if (!dial) return 'Please choose the country code.';
  const l = phoneLengths(dial, kind);
  if (!l) return d.length >= 6 && d.length <= 14 ? '' : 'Please enter a valid phone number.';
  if (l.includes(d.length)) return '';
  const what = kind === 'land' ? 'Landline numbers' : kind === 'mob' ? 'Mobile numbers' : 'Phone numbers';
  return `${what} for +${dial} need ${lengthText(l)} digits. You entered ${d.length}.`;
}
