// Stellarres-branded emails: submission notices, the customer's copy, invitations and reminders.
// {{LOGO}} is swapped for the logo address by lib/zoho.js when the email is sent.

export const COMPANY = 'Stellarres LLC FZ';
export const TRN = '104942409400003';
export const FORM_NAME = 'Customer Onboarding & e-Invoicing Form';
const TEAL = '#00515C', GREEN = '#17D184';

export const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function shell(inner) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#f4f3f1;font-family:Arial,Helvetica,sans-serif;color:#151515">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f3f1;padding:28px 12px"><tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;background:#ffffff;border:1px solid #dedcd8;border-radius:14px;overflow:hidden">
      <tr><td style="height:5px;line-height:5px;font-size:0;background-color:${TEAL}"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td width="62%" style="height:5px;background:${TEAL}"></td><td style="height:5px;background:${GREEN}"></td></tr></table></td></tr>
      <tr><td style="padding:24px 28px 4px"><img src="{{LOGO}}" alt="Stellarres" width="200" style="display:block;width:200px;max-width:100%;height:auto;border:0"><div style="margin-top:8px;font-size:11.5px;font-weight:700;color:#5d5d5d">TRN: ${TRN}</div></td></tr>
      ${inner}
      <tr><td style="padding:14px 28px 20px;border-top:1px solid #e8e6e2;font-size:11.5px;color:#5d5d5d;line-height:1.5">${COMPANY} &middot; ${esc(FORM_NAME)}<br>Questions? Email <a href="mailto:accounts@stellarres.com" style="color:${TEAL}">accounts@stellarres.com</a></td></tr>
    </table>
  </td></tr></table></body></html>`;
}

const heading = (eyebrow, title, intro) => `
      <tr><td style="padding:14px 28px 0">
        <p style="margin:0 0 6px;font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:${TEAL}">${esc(eyebrow)}</p>
        <h1 style="margin:0 0 10px;font-size:20px;line-height:1.3;color:#151515">${esc(title)}</h1>
        <p style="margin:0;color:#4a4a4a;font-size:14px;line-height:1.6">${intro}</p>
      </td></tr>`;

const factsTable = facts => `
      <tr><td style="padding:16px 28px 4px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${facts.filter(([, v]) => v).map(([k, v]) => `
        <tr><td style="padding:9px 0;border-bottom:1px solid #eeece8;color:#6b6b6b;font-size:13px;width:42%;vertical-align:top">${esc(k)}</td>
        <td style="padding:9px 0;border-bottom:1px solid #eeece8;color:#151515;font-size:13px;font-weight:600;vertical-align:top">${esc(v)}</td></tr>`).join('')}
      </table></td></tr>`;

const noteBox = html => `
      <tr><td style="padding:14px 28px 24px">
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:#e8f3f3;border:1px solid #b8d9d9;border-radius:10px"><tr>
          <td style="padding:12px 14px;font-size:13px;color:#3a3a3a;line-height:1.55">${html}</td>
        </tr></table>
      </td></tr>`;

// A button that also shows properly in Outlook for Windows (VML fallback).
const button = (href, label) => `
      <tr><td style="padding:20px 28px 6px" align="left">
        <!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${esc(href)}" style="height:46px;v-text-anchor:middle;width:280px;" arcsize="18%" stroke="f" fillcolor="${TEAL}"><w:anchorlock/><center style="color:#ffffff;font-family:Arial,sans-serif;font-size:15px;font-weight:bold;">${esc(label)}</center></v:roundrect><![endif]-->
        <!--[if !mso]><!-- --><a href="${esc(href)}" style="display:inline-block;background:${TEAL};color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;line-height:46px;padding:0 26px;border-radius:8px">${esc(label)}</a><!--<![endif]-->
        <p style="margin:12px 0 0;font-size:12px;color:#6b6b6b;line-height:1.5">If the button does not work, copy this link into your browser:<br><a href="${esc(href)}" style="color:${TEAL};word-break:break-all">${esc(href)}</a></p>
      </td></tr>`;

export function submissionEmail({ eyebrow, title, intro, facts, note }) {
  return shell(heading(eyebrow, title, intro) + factsTable(facts) + noteBox(note));
}

// kind: 'invite' | 'reminder'
export function invitationEmail({ kind, link, contactName, company, deadline, signOff }) {
  const dear = contactName ? `Dear ${esc(contactName)},` : 'Dear Sir / Madam,';
  const reminder = kind === 'reminder';
  const subject = reminder
    ? `Reminder: please update your customer details for UAE e-Invoicing | ${COMPANY}`
    : `Action required: update your customer details for UAE e-Invoicing | ${COMPANY}`;
  const intro = `${dear}<br><br>${reminder
    ? `This is a friendly reminder that we have not yet received the ${esc(FORM_NAME)}${company ? ` for <b>${esc(company)}</b>` : ''}.`
    : `We are updating our customer records in preparation for the UAE Electronic Invoicing (e-Invoicing) requirements under the Federal Tax Authority (FTA) regulations.`}<br><br>
    Please complete the short online form${company && !reminder ? ` for <b>${esc(company)}</b>` : ''} with your company, tax registration and e-Invoicing details, and upload the supporting documents.${deadline ? ` We kindly ask you to submit it by <b>${esc(deadline)}</b>.` : ''}`;
  const html = shell(
    heading(reminder ? 'Reminder' : 'UAE e-Invoicing', reminder ? 'Your customer details are still pending' : 'Please update your customer details', intro) +
    button(link, 'Open the form') +
    noteBox(`<b>What you will need:</b> trade license, VAT and Corporate Tax certificates, Ejari or tenancy contract, audit reports for the last 3 years (optional), and passport, UAE visa and Emirates ID copies for owners and authorised signatories. Progress is saved on your device, so you can finish later.`) +
    `<tr><td style="padding:0 28px 22px;font-size:14px;color:#4a4a4a;line-height:1.6">Thank you for your cooperation.<br><br>Kind regards,<br><b>${esc(signOff || `Accounts Team, ${COMPANY}`)}</b></td></tr>`,
  );
  return { subject, html };
}
