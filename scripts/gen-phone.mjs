// Writes lib/phone-lengths.js: how many digits landline and mobile numbers have for every country code.
// Source: Google's libphonenumber data. Run again (npm run gen:phone) after updating libphonenumber-js.
import { getCountries, getCountryCallingCode, Metadata, parsePhoneNumber } from 'libphonenumber-js/core';
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const req = createRequire(import.meta.url);
const meta = req('libphonenumber-js/metadata.max.json'), mobile = req('libphonenumber-js/examples.mobile.json');
const M = new Metadata(meta), out = {};
for (const c of getCountries(meta)) {
  const dial = getCountryCallingCode(c, meta), o = out[dial] ||= { l: new Set(), m: new Set(), z: false };
  M.selectNumberingPlan(c);
  const plan = M.numberingPlan;
  for (const [k, t] of [['l', 'FIXED_LINE'], ['m', 'MOBILE']]) {
    const type = plan.type(t);
    const lens = (type && type.possibleLengths()) || plan.possibleLengths();
    lens.forEach(n => o[k].add(n));
    // Some countries (Italy, Ivory Coast, Gabon...) have numbers that really start with 0. Everywhere else a leading 0 is dropped.
    const re = type && type.pattern() && new RegExp(`^(?:${type.pattern()})$`);
    if (re && !o.z) for (const n of lens) for (let i = 0; i < 4000 && !o.z; i++) o.z = re.test('0' + Array.from({ length: n - 1 }, () => Math.floor(Math.random() * 10)).join(''));
  }
}
// A sample number per code, shown in the empty field in that country's own spacing: '9212 3456' for an Oman mobile.
const spaced = (nat, dial, c) => parsePhoneNumber('+' + dial + nat, meta).formatInternational().replace('+' + dial, '').replace(/\D+/g, ' ').trim();
const landline = (type, lens) => {
  const re = new RegExp(`^(?:${type.pattern()})$`);
  for (const n of lens) for (let k = 0; k < 6 && k < n; k++) for (let a = k ? 10 ** (k - 1) : 0; a < 10 ** k; a++) {
    const t = ((k ? String(a) : '') + '1234567890123').slice(0, n);
    if (re.test(t)) return t;
  }
  return '';
};
const samples = {};
for (const d of Object.keys(out)) {
  const c = meta.country_calling_codes[d][0];
  M.selectNumberingPlan(c);
  const t = M.numberingPlan.type('FIXED_LINE');
  // the usual length is the longest one that still fits every rule, so try long numbers first
  const lens = t ? [...(t.possibleLengths() || M.numberingPlan.possibleLengths())].sort((a, b) => b - a).filter(n => n <= 10) : [];
  const mob = mobile[c] || '', land = t && t.pattern() ? landline(t, lens) : '';
  samples[d] = [land && spaced(land, d), mob && spaced(mob, d)];
}
// better known samples
samples['971'] = ['4 123 4567', '50 123 4567'];
for (const [d, land] of [['91', '22 1234 5678'], ['49', '30 12345678'], ['39', '06 1234 5678'], ['44', '20 1234 5678'], ['229', '01 2021 2345'], ['378', '0549 886 377']]) samples[d][0] = land;
for (const d of ['39', '378', '225', '226', '229', '241', '242']) out[d].z = true; // always, whatever the random check above found
const sort = s => [...s].sort((a, b) => a - b);
const rows = Object.entries(out).map(([d, o]) => `  ${JSON.stringify(d)}: [${JSON.stringify(sort(o.l))}, ${JSON.stringify(sort(o.m))}${o.z ? ', 1' : ''}],`);
writeFileSync('src/phone-samples.js', `// Made by scripts/gen-phone.mjs. Country code: [sample landline, sample mobile]\nexport const SAMPLES = ${JSON.stringify(samples).replace(/\],/g, '],\n')};\n`);
writeFileSync('lib/phone-lengths.js', `// Made by scripts/gen-phone.mjs. Country code: [landline digits, mobile digits, 1 if numbers can start with 0]\nexport const PHONE = {\n${rows.join('\n')}\n};\n`);
console.log(rows.length, 'codes; leading zero kept for', Object.keys(out).filter(d => out[d].z).join(' '));
