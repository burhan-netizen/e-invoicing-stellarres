# Stellarres customer onboarding and UAE e-Invoicing form

Customer form for Stellarres LLC FZ (TRN 104942409400003), with invitations and reminders by email.
Everything runs on Stellarres' own Zoho account: emails from Zoho Mail (accounts@stellarres.com), documents in WorkDrive,
and the tracking sheet in Zoho Sheet. The site is static (`public/`) with a few Vercel functions (`api/`). Vercel stores nothing.

## How it works

1. **The form** (`public/index.html`, `src/app.js`): 11 steps, progress saved on the customer's device.
   Questions and required-field rules live in `lib/schema.js`; the browser and the server use the same rules.
2. **Documents**: when the customer submits, each file goes straight into a new WorkDrive folder for that submission
   (`api/upload-token.js`, `api/upload.js`). Photos are compressed in the browser. Files above 3.5 MB go up in parts and are joined again.
3. **Submit** (`api/submit.js`): checks every answer again, builds a Stellarres-branded PDF of all answers with the documents as annexes
   (`lib/pdf.js`), renames the WorkDrive folder to "Company name - reference", saves the PDF there, emails it to accounts@stellarres.com,
   sends the customer a copy, and adds rows to the Submissions and People tabs of the Zoho Sheet.
4. **Invitations and reminders** (`lib/sender.js`, `public/admin.html`): recipients go in the Recipients tab. From `/admin.html`
   you start invitations or reminders; emails go out in batches every 15 minutes (`.github/workflows/send-emails.yml` calls `/api/cron`),
   to stay within Zoho Mail's hourly sending limit. Each person gets a personal link, so their row turns to "Submitted" when they submit.

## One-time setup

### 1. Zoho Sheet
Sign in to Zoho as accounts@stellarres.com, open Zoho Sheet and import `setup/Stellarres e-Invoicing sheet.xlsx`
(it has the five tabs: Recipients, Settings, Submissions, People, Send log, with their header rows). Keep the tab names and headers as they are.
The sheet ID is the long code in its address: `https://sheet.zoho.com/sheet/open/<SHEET ID>/...`

### 2. WorkDrive folder
Create a folder in WorkDrive (for example "e-Invoicing submissions") and copy its ID from the address bar
(`https://workdrive.zoho.com/.../folders/<FOLDER ID>`). Each submission gets its own subfolder inside it.

### 3. Zoho API connection (refresh token)
1. Go to the Zoho API Console for the account's data centre (for example https://api-console.zoho.com), click **Add Client** > **Self Client**.
2. Copy the Client ID and Client Secret.
3. In **Generate Code**, paste these scopes, choose 10 minutes, and click Create:
   `ZohoMail.messages.CREATE,ZohoMail.accounts.READ,WorkDrive.files.ALL,ZohoFiles.files.ALL,ZohoSheet.dataAPI.UPDATE,ZohoSheet.dataAPI.READ`
4. Within 10 minutes, swap the code for a refresh token (use the accounts address of the data centre):
   ```
   curl -X POST "https://accounts.zoho.com/oauth/v2/token" \
     -d grant_type=authorization_code -d client_id=CLIENT_ID -d client_secret=CLIENT_SECRET -d code=THE_CODE
   ```
   Keep the `refresh_token` from the answer. It does not expire unless it is revoked.

### 4. Vercel environment variables

| Name | Value |
| --- | --- |
| `ZOHO_DC` | The ending of the Zoho address the account uses: `com`, `eu`, `in`, `com.au`, `jp`, `ca`, `ae` or `sa` |
| `ZOHO_CLIENT_ID` / `ZOHO_CLIENT_SECRET` | From step 3 |
| `ZOHO_REFRESH_TOKEN` | From step 3 |
| `ZOHO_SHEET_ID` | From step 1 |
| `ZOHO_WORKDRIVE_FOLDER_ID` | From step 2 |
| `MAIL_FROM` | `accounts@stellarres.com` (the mailbox the token belongs to) |
| `MAIL_TO` | Who gets new submissions, default `accounts@stellarres.com` (comma separate for more) |
| `SITE_URL` | The live form address, used in invitation links, for example `https://e-invoicing.stellarres.com` |
| `FORM_SECRET` | Any long random text. Seals the upload tickets |
| `ADMIN_PASSWORD` | Password for `/admin.html` |
| `CRON_SECRET` | Any long random text, also saved in GitHub (below) |
| `SEND_CUSTOMER_COPY` | Optional. `false` stops the copy to the customer |
| `ZOHO_MAIL_ACCOUNT_ID` | Optional. Found automatically from `MAIL_FROM` |

### 5. GitHub Actions (sending schedule)
In this repository: Settings > Secrets and variables > Actions, add `SITE_URL` and `CRON_SECRET` (same values as in Vercel).
The workflow runs every 15 minutes and does nothing unless sending was started from the admin page.

## Using it

- Paste recipients into the Recipients tab: Company, Contact name, Email, Type. Leave the other columns empty.
- Set the deadline and sign-off in the Settings tab (optional).
- Open `/admin.html`, send yourself a test, then click **Start sending invitations**. The first batch goes at once, the rest every 15 minutes.
- Later, click **Send reminders**: one reminder to everyone who has not submitted and was last emailed at least "Days between reminders" days ago.
- Zoho Mail allows roughly 50 to 500 external emails an hour depending on the account's sending reputation. Keep "Batch size" at 10 or less.

## Local build

`npm install && npm run build` (bundles `src/app.js` into `public/app.js`).
After changing questions in `lib/schema.js`, run `npm run sheet-template` and add any new column headers to the live sheet by hand.

Fonts in `lib/assets` are Inter (SIL Open Font License).
