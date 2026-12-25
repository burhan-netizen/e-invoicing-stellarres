# Stellarres customer onboarding and UAE e-Invoicing form

Customer form for Stellarres LLC FZ (TRN 104942409400003), with invitations and reminders by email.
Emails go out from Zoho Mail (accounts@stellarres.com). Documents are kept in Google Drive and tracking in a Google Sheet, both in
Stellarres' own Google account. The site is static (`public/`) with a few Vercel functions (`api/`). Vercel stores nothing.

## How it works

1. **The form** (`public/index.html`, `src/app.js`): 11 steps, progress saved on the customer's device.
   Questions and required-field rules live in `lib/schema.js`; the browser and the server use the same rules.
2. **Documents**: when the customer submits, each file goes into a new Google Drive folder for that submission
   (`api/upload-token.js`, `api/upload.js`). Photos are compressed in the browser. Files above 3.5 MB go up in parts and are joined again.
3. **Submit** (`api/submit.js`): checks every answer again, builds a Stellarres-branded PDF of all answers with the documents as annexes
   (`lib/pdf.js`), renames the folder to "Company name - reference", saves the PDF there, emails it to accounts@stellarres.com,
   sends the customer a copy, and adds rows to the Submissions and People tabs.
4. **Invitations and reminders** (`lib/sender.js`, `public/admin.html`): recipients go in the Recipients tab. From `/admin.html`
   you start invitations or reminders; emails go out in batches every 15 minutes, to stay within Zoho Mail's hourly sending limit.
   Each person gets a personal link, so their row turns to "Submitted" when they submit.
5. **Google side** (`google-sheet/Code.gs`, called by `lib/google.js`): one Apps Script web app that reads and writes the sheet and Drive,
   and runs the 15-minute timer. Every request needs the shared secret, and it can only open folders and files this form made.

## One-time setup

### 1. Google Sheet, Drive and script (signed in as the Google account that will own the documents)
1. Create a blank Google Sheet, for example "Stellarres e-Invoicing". Open Extensions > Apps Script.
2. Paste `google-sheet/Code.gs` over what is there and save.
3. Choose `setup` in the toolbar, click Run and allow access. The execution log shows the SECRET.
4. Deploy > New deployment > Web app. Execute as: **Me**. Who has access: **Anyone**. Copy the Web app URL.

The tabs are made automatically the first time someone signs in to `/admin.html`.

### 2. Zoho Mail connection (signed in as accounts@stellarres.com)
1. In https://api-console.zoho.com click **Add Client** > **Self Client**. Copy the Client ID and Client Secret.
2. In **Generate Code**, paste these scopes, choose 10 minutes, and click Create: `ZohoMail.messages.CREATE,ZohoMail.accounts.READ`
3. Within 10 minutes, swap the code for a refresh token:
   ```
   curl -X POST "https://accounts.zoho.com/oauth/v2/token" \
     -d grant_type=authorization_code -d client_id=CLIENT_ID -d client_secret=CLIENT_SECRET -d code=THE_CODE
   ```
   Keep the `refresh_token` from the answer. It does not expire unless it is revoked.

### 3. Vercel environment variables

| Name | Value |
| --- | --- |
| `GOOGLE_SCRIPT_URL` | Web app URL from step 1 |
| `GOOGLE_SCRIPT_SECRET` | SECRET from step 1 |
| `GOOGLE_SHEET_URL` | Address of the Google Sheet, for the link on the admin page |
| `ZOHO_DC` | The ending of the Zoho address the account uses: `com` for Stellarres |
| `ZOHO_CLIENT_ID` / `ZOHO_CLIENT_SECRET` / `ZOHO_REFRESH_TOKEN` | From step 2 |
| `MAIL_FROM` | `accounts@stellarres.com` (the mailbox the token belongs to) |
| `MAIL_TO` | Who gets new submissions, default `accounts@stellarres.com` (comma separate for more) |
| `SITE_URL` | The live form address, used in invitation links, currently `https://stellarres-e-invoicing.vercel.app`. The old address (e-invoicing-stellarres.vercel.app) forwards to it, see `vercel.json` |
| `FORM_SECRET` | Any long random text. Seals the upload tickets |
| `ADMIN_PASSWORD` | Password for `/admin.html` |
| `SEND_CUSTOMER_COPY` | Optional. `false` stops the copy to the customer |
| `ZOHO_MAIL_ACCOUNT_ID` | Optional. Found automatically from `MAIL_FROM` |

## Using it

- Paste recipients into the Recipients tab: Company, Contact name, Email, Type. Leave the other columns empty.
- Set the deadline and sign-off in the Settings tab (optional).
- Open `/admin.html`, send yourself a test, then click **Start sending invitations**. The first batch goes at once, the rest every 15 minutes.
- Later, click **Send reminders**: one reminder to everyone who has not submitted and was last emailed at least "Days between reminders" days ago.
- Zoho Mail allows roughly 50 to 500 external emails an hour depending on the account's sending reputation. Keep "Batch size" at 10 or less.

## Local build

`npm install && npm run build` (bundles `src/app.js` into `public/app.js`).
Phone number lengths per country are in `lib/phone-lengths.js` (`npm run gen:phone` remakes it after updating libphonenumber-js).
New questions in `lib/schema.js` get their own sheet columns automatically.

Fonts in `lib/assets` are Inter (SIL Open Font License).
