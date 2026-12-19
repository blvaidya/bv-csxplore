# CSXplore Financial Self-Assessment & Gap Analysis

A React + TypeScript + Vite single-page application for Indian families to self-assess financial readiness, visualize future expenses (3-phase child education, marriage, house, car, retirement), identify life/health insurance and retirement gaps, and request a 1:1 consultation.

## Local Development

```bash
cd financial-planning-assessment
npm install
npm run dev
```

Run unit tests and production build:

```bash
npm test
npm run build
```

## Private Google Sheet Lead Setup (Zero Secrets in GitHub)

1. Create a private **Google Sheet** in your Google Drive (keep sharing set to **Restricted — Only You**). Copy its Spreadsheet ID from the URL (`https://docs.google.com/spreadsheets/d/<SPREADSHEET_ID>/edit`).
2. Open [script.google.com](https://script.google.com) → **New Project** → paste the contents of `apps-script/lead-handler.gs`.
3. In Apps Script, go to **Project Settings → Script Properties** and add:
   - `SPREADSHEET_ID`: your private Google Sheet ID
   - `SHEET_NAME`: `Leads`
   - `NOTIFY_EMAIL`: `bv@csxplore.com` (or your preferred email)
4. Click **Deploy → New deployment → Web app**:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
5. Copy the generated Web App URL (`https://script.google.com/macros/s/.../exec`).
6. In your GitHub repo, go to **Settings → Secrets and variables → Actions → Variables** and add:
   - `VITE_LEAD_ENDPOINT_URL` = your deployed Apps Script Web App URL
   - *(Optional)* `VITE_ADVISOR_WHATSAPP` = `91XXXXXXXXXX` (digits only, no `+`)

## GitHub Pages Deployment

The workflow `.github/workflows/deploy-pages.yml` automatically:
1. Builds `financial-planning-assessment/dist/`.
2. Combines the root static homepage (`index.html`, `CNAME`, icons, banners) with `/financial-planning-assessment/`.
3. Publishes to GitHub Pages via GitHub Actions.

*(In your GitHub repo: **Settings → Pages → Source**, select **GitHub Actions**.)*
