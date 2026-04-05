# GForms Prefill — Database to Google Forms Pre-population Prototype

A lightweight full-stack prototype demonstrating how to collect user data via a local web form, persist it to a database, and automatically pre-populate a Google Form with a single click — so the end user only needs to press **Submit**.

> Built as an engineering experiment to explore the Google Forms pre-fill URL mechanism without requiring the Google Forms API, OAuth, or any third-party integrations.

---

## Demo Flow

```
┌──────────────────────────────────────────────────────────────────────┐
│                                                                      │
│  1. User fills    2. POST to      3. Express      4. Record         │
│     local form ──► /api/      ──► writes to   ──► appears          │
│     (HTML UI)     submissions     db.json          in list          │
│                                                                      │
│  5. Click         6. GET          7. Backend     8. Google Form     │
│    "Fill      ──► /prefill    ──► builds URL ──► opens           │
│     GForm"        endpoint        from DB         pre-filled  → ✅  │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘
```

---

## Tech Stack

| Layer      | Technology                  | Reason                                        |
|------------|-----------------------------|-----------------------------------------------|
| Frontend   | HTML + Vanilla JS + CSS     | Zero build step, runs in any browser          |
| Backend    | Node.js + Express           | Minimal REST API, serves static frontend      |
| Database   | lowdb (JSON file)           | No native compilation, no external server     |
| Integration| Google Forms Pre-fill URLs  | Native Google feature — no API/OAuth needed   |

---

## Project Structure

```
gforms-prefill/
├── public/
│   └── index.html          # Frontend UI — form + records list
├── server.js               # Express REST API + pre-fill URL builder
├── database.js             # DB read/write helpers (lowdb wrapper)
├── gforms.config.js        # ⚠️  Your Form ID + Entry IDs go here
├── package.json            # Dependencies
├── submissions.db.json     # Auto-created on first run (gitignored)
└── README.md
```

---

## How It Works

### The Core Mechanism — Google Forms Pre-fill URLs

Google Forms natively supports pre-populating fields via URL query parameters. Every question in a Google Form has a unique numeric **Entry ID**. Appending those as query parameters injects values into the form:

```
https://docs.google.com/forms/d/e/{FORM_ID}/viewform
  ?entry.1252558068=John+Doe
  &entry.648967292=john%40email.com
  &entry.1069613130=081234567890
  &entry.475916588=Jakarta
  &entry.690906870=Some+notes+here
```

**No Google API. No OAuth. No webhooks.** The backend reads a record from the database, maps each field to its corresponding Entry ID, constructs this URL using `URLSearchParams` (which handles encoding automatically), and returns it to the frontend. The frontend opens it in a new tab.

### API Endpoints

| Method | Endpoint                        | Description                              |
|--------|---------------------------------|------------------------------------------|
| GET    | `/api/submissions`              | List all records, newest first           |
| POST   | `/api/submissions`              | Create a new record                      |
| GET    | `/api/submissions/:id`          | Retrieve a single record                 |
| DELETE | `/api/submissions/:id`          | Delete a record                          |
| GET    | `/api/submissions/:id/prefill`  | Generate pre-filled Google Form URL      |

All responses follow the shape `{ ok: boolean, data?: object, error?: string }`.

---

## Prerequisites

- [Node.js](https://nodejs.org) v18 or higher
- A Google account to create a Google Form
- Git

---

## Setup Guide

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/gforms-prefill.git
cd gforms-prefill
```

### 2. Install dependencies

```bash
npm install
```

### 3. Create your Google Form

Go to [forms.google.com](https://forms.google.com) and create a new form with **exactly these 5 fields** in this order:

| # | Field Label    | Question Type | Required |
|---|----------------|---------------|----------|
| 1 | Full Name      | Short answer  | ✅       |
| 2 | Email Address  | Short answer  | ✅       |
| 3 | Phone Number   | Short answer  | ✅       |
| 4 | City           | Short answer  | ✅       |
| 5 | Notes          | Paragraph     | ❌       |

> The labels don't need to match exactly — what matters are the Entry IDs you'll extract in the next step.

### 4. Get your Form ID and Entry IDs

**Form ID:**

Open the published form. The URL looks like:
```
https://docs.google.com/forms/d/e/1FAIpQLSe_XXXXXXXXXXXX/viewform
                                   ^^^^^^^^^^^^^^^^^^^^^^^^^^^^
                                   This is your FORM_ID
```

**Entry IDs (Pre-fill method):**

1. In the form editor, click **⋮ menu** (top right) → **"Get pre-filled link"**
2. Type any dummy text into every field (e.g. `"test"`)
3. Click **"Get link"** → copy the generated URL

The URL will look like this:
```
https://docs.google.com/forms/d/e/YOUR_FORM_ID/viewform?usp=pp_url
  &entry.123456789=test
  &entry.987654321=test
  &entry.111222333=test
  &entry.444555666=test
  &entry.777888999=test
```

Match each `entry.XXXXXXXXX` to its field by order (1→`full_name`, 2→`email`, 3→`phone`, 4→`city`, 5→`notes`).

### 5. Configure `gforms.config.js`

```js
module.exports = {
  FORM_ID: "1FAIpQLSe_YOUR_REAL_FORM_ID_HERE",

  ENTRY_IDS: {
    full_name : "entry.123456789",
    email     : "entry.987654321",
    phone     : "entry.111222333",
    city      : "entry.444555666",
    notes     : "entry.777888999",
  },
};
```

### 6. Run the server

```bash
node server.js
```

Expected output:
```
✅  DB ready  →  /path/to/submissions.db.json
🚀  Server →  http://localhost:3000
📡  API
    GET    /api/submissions
    POST   /api/submissions
    GET    /api/submissions/:id
    DELETE /api/submissions/:id
    GET    /api/submissions/:id/prefill
```

### 7. Open the app

Navigate to **[http://localhost:3000](http://localhost:3000)** in your browser.

> ⚠️ Do **not** open `index.html` directly as a file. It must be served through the Express server so API calls resolve correctly.

---

## Usage

1. Fill in the form fields in the left panel
2. Click **SAVE TO DATABASE** (or press `Ctrl+Enter`)
3. The record appears in the right panel list
4. Click **↗ Fill GForm** on any record
5. Your Google Form opens in a new tab with all fields pre-populated
6. Review and click **Submit** on the Google Form ✅

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| `npm` not recognized | Install Node.js from nodejs.org, restart terminal |
| PowerShell execution policy error | Run `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned` |
| `EADDRINUSE` on port 3000 | Run `$env:PORT=4000; node server.js` to use a different port |
| "Could not connect to API" in browser | You're opening the HTML file directly — use `http://localhost:3000` instead |
| Google Form opens blank (no pre-fill) | Entry IDs in `gforms.config.js` don't match your form — re-extract them |
| Google Drive "file does not exist" error | `FORM_ID` in `gforms.config.js` is still the placeholder value |

---

## Extending This Prototype

| Goal | What to change |
|------|----------------|
| Add more fields | Add DB column in `database.js`, input in `index.html`, entry ID in `gforms.config.js` |
| Switch to PostgreSQL | Replace `database.js` with `pg` pool queries — `server.js` stays the same |
| Switch to SQLite | Replace `database.js` with `better-sqlite3` — everything else unchanged |
| Multiple Google Form targets | Add a `form_type` field, map different record types to different configs |
| Auto-submit the form | Use Puppeteer to fill and submit programmatically without user interaction |
| Track Google Form responses | Use Google Apps Script to POST back to your API when the form is submitted |

---

## Why Not Use the Google Forms API?

The official Google Forms API requires OAuth 2.0, a Google Cloud project, service account credentials, and significantly more setup. For a prototype or internal tool where you control the form, the pre-fill URL approach is:

- **Faster to implement** — no credentials, no token refresh
- **Zero dependencies** on Google's API quotas or rate limits
- **Fully transparent** — the URL is human-readable and debuggable in any browser

The tradeoff is that the user must still click Submit manually. If you need fully automated submission, Puppeteer or the official API would be the next step.

---

## License

MIT — free to use, modify, and distribute.
