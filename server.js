/**
 * server.js
 * ---------
 * Express REST API + static file server.
 *
 * Endpoints
 * ─────────
 *  GET    /api/submissions              List all records
 *  POST   /api/submissions              Create a new record
 *  GET    /api/submissions/:id          Get one record
 *  DELETE /api/submissions/:id          Delete a record
 *  GET    /api/submissions/:id/prefill  Build + return the Google Form pre-fill URL
 */

const express = require("express");
const cors    = require("cors");
const path    = require("path");

const db     = require("./database");
const config = require("./gforms.config");

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ─────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));  // serves index.html


// ── Google Forms URL builder ───────────────────────────────────
/**
 * Constructs a pre-filled Google Forms URL from a submission record.
 * Google Forms accepts query params in the format:
 *   entry.XXXXXXXXX=URL-encoded-value
 *
 * Opening this URL shows the form with fields already filled in.
 * The user only needs to click "Submit".
 *
 * @param {object} submission
 * @returns {string} Full pre-fill URL
 */
function buildPrefillURL(submission) {
  const base   = `https://docs.google.com/forms/d/e/${config.FORM_ID}/viewform`;
  const e      = config.ENTRY_IDS;

  // URLSearchParams handles proper percent-encoding automatically
  const params = new URLSearchParams([
    [e.full_name, submission.full_name],
    [e.email,     submission.email],
    [e.phone,     submission.phone],
    [e.city,      submission.city],
    [e.notes,     submission.notes || ""],
  ]);

  return `${base}?${params.toString()}`;
}


// ── Routes ─────────────────────────────────────────────────────

// GET /api/submissions
app.get("/api/submissions", (_req, res) => {
  try {
    res.json({ ok: true, data: db.getAllSubmissions() });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});


// POST /api/submissions
app.post("/api/submissions", (req, res) => {
  try {
    const { full_name, email, phone, city, notes } = req.body;

    // Validate required fields
    const missing = ["full_name", "email", "phone", "city"].filter(f => !req.body[f]?.trim());
    if (missing.length) {
      return res.status(400).json({ ok: false, error: `Missing required fields: ${missing.join(", ")}` });
    }

    const record = db.createSubmission({ full_name: full_name.trim(), email: email.trim(), phone: phone.trim(), city: city.trim(), notes: (notes || "").trim() });
    res.status(201).json({ ok: true, data: record });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});


// GET /api/submissions/:id
app.get("/api/submissions/:id", (req, res) => {
  try {
    const record = db.getSubmissionById(req.params.id);
    if (!record) return res.status(404).json({ ok: false, error: "Record not found." });
    res.json({ ok: true, data: record });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});


// DELETE /api/submissions/:id
app.delete("/api/submissions/:id", (req, res) => {
  try {
    const record = db.getSubmissionById(req.params.id);
    if (!record) return res.status(404).json({ ok: false, error: "Record not found." });
    db.deleteSubmission(req.params.id);
    res.json({ ok: true, message: `Record #${req.params.id} deleted.` });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});


// GET /api/submissions/:id/prefill
// Returns the pre-fill URL (and optionally opens it server-side for debugging)
app.get("/api/submissions/:id/prefill", (req, res) => {
  try {
    const record = db.getSubmissionById(req.params.id);
    if (!record) return res.status(404).json({ ok: false, error: "Record not found." });

    const url = buildPrefillURL(record);
    res.json({ ok: true, url, record });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});


// ── Start ──────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀  Server →  http://localhost:${PORT}`);
  console.log(`📡  API`);
  console.log(`    GET    /api/submissions`);
  console.log(`    POST   /api/submissions`);
  console.log(`    GET    /api/submissions/:id`);
  console.log(`    DELETE /api/submissions/:id`);
  console.log(`    GET    /api/submissions/:id/prefill\n`);
});
