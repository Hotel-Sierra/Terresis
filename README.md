# Terresis South Asia · Commercial Prospecting & Outreach Board

A static, zero-maintenance B2B prospecting and commercial intelligence workspace built for **Terresis (Groupe Roullier — Industrial Minerals)**. Tailored for South Asia accounts across **Manmag**, **XPmag**, and **XLcure**.

Works **100% out of the box without an API key** and unlocks **live Gemini AI research, plant/buyer discovery, and web-grounded link intel** when a user adds their own key in Settings (`localStorage` only, never hardcoded).

## Key Capabilities

- **Executive KPI Bar**: Live clickable counters for Total Accounts, High Priority, Ready to Send (`New`), Contacted / Sent, and Replied & Active.
- **Pre-Loaded Demo Dataset**: 12 realistic Indian industrial manufacturers across Gujarat, Maharashtra, and Tamil Nadu (Rubber Compounding, Specialty Chemicals, Ceramics & Glass, Sugar Refining, Construction Chemicals, and Precast & Concrete). Includes intentionally missing contact rows to demonstrate validation alerts.
- **Instant Filtering & Bulk Actions**: Filter by Industry, State/Hub, Product (`Manmag`, `XPmag`, `XLcure`), Priority, Status, Missing Contact Info, and full-text search (`/` shortcut). Sortable columns and bulk Research / Status / Export / Delete toolbar.
- **Excel / CSV / Google Sheets Import**: Drag-and-drop `.xlsx`, `.xls`, and `.csv` upload (SheetJS) plus TSV paste from Google Sheets with smart case-insensitive column mapping, validation preview, and sample CSV download.
- **Missing Contact Validation & Error Alerts**: Visually flags missing emails or WhatsApp numbers and prevents broken links with actionable error toasts that jump directly to the editable field in the Account Inspector Drawer.
- **Auto-Research & Priority Scoring**:
  - **With Gemini API Key**: Live research (with optional Google Search grounding), priority scoring, product matching, 3-bullet commercial brief, target buyer roles, and tailored email/WhatsApp pitches.
  - **Without API Key**: Deterministic keyword-based scoring and clean variable templates.
- **1-Click Link Paste Intel & AI Discovery**:
  - Paste any company URL to pull a 3-bullet commercial brief and add straight to the board.
  - Discover plants (e.g. *"Rubber gasket manufacturers in Pune"*) or search buyer roles at a specific company.
- **1-Click Email & WhatsApp Outreach**:
  - Clean preview & edit modal with 4 B2B templates (short human tone, auto-sanitized with no em-dashes), Copy, Default Mail App (`mailto:`), Gmail Web, and optional auto-mark as `Contacted`.
  - WhatsApp `wa.me` launcher with automatic Indian `+91` normalization.
- **Manager & Team Views**:
  - **Territory & Analytics**: Pipeline volume (MT/yr), product mix, state density, outreach engagement rate, data hygiene score, 1-click **Copy Manager Brief**, and print-ready layout.
  - **Follow-up Queue**: Overdue/due today tasks, high-priority ready-to-send accounts, and missing contact enrichment list.
  - **Product Playbook**: Technical cheat-sheet for `Manmag`, `XPmag`, and `XLcure` with applications, buyer personas, discovery questions, and objection handlers.
  - **Activity Log**: Timestamped audit trail of outreach, research, imports, and status updates.
- **1-Click Export**: Export current view or selected rows to **Excel (`.xlsx`)** or **CSV**, plus safe JSON workspace backup (excludes API key).

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## Deploy to GitHub Pages (Public Link)

This repository includes `.github/workflows/deploy.yml` and uses `base: './'` in `vite.config.ts`, so it deploys cleanly to any GitHub Pages repository URL.

1. Create a new public repository on GitHub (e.g. `terresis-south-asia-board`).
2. Push this project to the `main` branch:
   ```bash
   git add .
   git commit -m "Initial commit: Terresis South Asia Prospecting Board"
   git remote add origin https://github.com/<your-username>/<repo-name>.git
   git push -u origin main
   ```
3. In GitHub, go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
4. Your public link will be live at `https://<your-username>.github.io/<repo-name>/` within ~60 seconds.

## Privacy & API Key Safety

- No API keys are hardcoded or included in the build.
- Any Gemini API key entered in **Settings** is stored exclusively in your browser's `localStorage`.
- All requests to Gemini are made directly from the client browser.
- Demo records use safe `.example.in` placeholder domains.
