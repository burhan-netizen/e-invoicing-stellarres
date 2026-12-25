// Writes lib/phone-lengths.js: how many digits landline and mobile numbers have for every country code.
// Source: Google's libphonenumber data. Run again (npm run gen:phone) after updating libphonenumber-js.
import { getCountries, getCountryCallingCode, Metadata } from 'libphonenumber-js/core';
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const meta = createRequire(import.meta.url)('libphonenumber-js/metadata.max.json');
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
const sort = s => [...s].sort((a, b) => a - b);
const rows = Object.entries(out).map(([d, o]) => `  ${JSON.stringify(d)}: [${JSON.stringify(sort(o.l))}, ${JSON.stringify(sort(o.m))}${o.z ? ', 1' : ''}],`);
writeFileSync('lib/phone-lengths.js', `// Made by scripts/gen-phone.mjs. Country code: [landline digits, mobile digits, 1 if numbers can start with 0]\nexport const PHONE = {\n${rows.join('\n')}\n};\n`);
console.log(rows.length, 'codes; leading zero kept for', Object.keys(out).filter(d => out[d].z).join(' '));
