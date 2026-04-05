/**
 * database.js
 * -----------
 * Thin wrapper around lowdb (v1) — a JSON file-based store.
 * Data is persisted to  submissions.db.json  in the project root.
 *
 * Why lowdb for a prototype?
 *   • Zero native compilation (unlike sqlite3 / better-sqlite3)
 *   • No external server (unlike Postgres / MySQL)
 *   • Human-readable file you can open in any editor
 *   • Drop-in replacement path: swap this file for a real DB adapter later
 */

const low      = require("lowdb");
const FileSync = require("lowdb/adapters/FileSync");
const path     = require("path");

// ── Bootstrap ─────────────────────────────────────────────────
const DB_FILE = path.join(__dirname, "submissions.db.json");
const adapter = new FileSync(DB_FILE);
const db      = low(adapter);

// Seed default structure on first run
db.defaults({ submissions: [], _seq: 1 }).write();
console.log(`✅  DB ready  →  ${DB_FILE}`);


// ── Helpers ────────────────────────────────────────────────────

/**
 * Create a new submission record.
 * @param {{ full_name, email, phone, city, notes }} fields
 * @returns {object} The saved record (with id + created_at)
 */
function createSubmission({ full_name, email, phone, city, notes = "" }) {
  const id         = db.get("_seq").value();
  const created_at = new Date().toISOString();           // UTC ISO-8601

  const record = { id, full_name, email, phone, city, notes, created_at };

  db.get("submissions").push(record).write();
  db.update("_seq", n => n + 1).write();

  return record;
}

/**
 * Return all submissions, newest first.
 * @returns {object[]}
 */
function getAllSubmissions() {
  return db.get("submissions").orderBy("id", "desc").value();
}

/**
 * Return a single submission by id, or null if not found.
 * @param {number|string} id
 * @returns {object|null}
 */
function getSubmissionById(id) {
  return db.get("submissions").find({ id: Number(id) }).value() ?? null;
}

/**
 * Delete a submission by id.
 * @param {number|string} id
 */
function deleteSubmission(id) {
  db.get("submissions").remove({ id: Number(id) }).write();
}


module.exports = { createSubmission, getAllSubmissions, getSubmissionById, deleteSubmission };
