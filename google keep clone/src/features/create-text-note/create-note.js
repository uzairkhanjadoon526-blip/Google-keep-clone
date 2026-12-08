/**
 * Feature #1 — Create text note (title + body).
 *
 * Implements the input / state / output rules from the spec
 * (specs/feature-01-create-text-note.md), which was reverse-engineer-traced
 * from com.google.android.apps.keep v5.26.471.01.90.
 *
 * Out of scope for this feature: checklist items, drawings, photos, audio,
 * reminders, sharing/collaborators, labels CRUD, Docs/Takeout export.
 */

import { Note, INDEX_KEY } from "./storage.js";

/** Error thrown when createNote input violates the spec's input rules. */
export class ValidationError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "ValidationError";
    this.code = code; // e.g. "INVALID_NOTE_TYPE", "EMPTY_DRAFT"
  }
}

/** The only noteType Feature #1 accepts. */
export const NOTE_TYPE_TEXT = "TYPE_NOTE";

/** All note types Keep supports (from DEX: TYPE_NOTE, TYPE_LIST, etc.). */
const KNOWN_NOTE_TYPES = new Set([
  "TYPE_NOTE",
  "TYPE_LIST",
  "TYPE_DRAWING",
  "TYPE_PHOTO",
  "TYPE_AUDIO",
]);

/**
 * Generate a unique note id (mirrors noteId from KeepProviderImpl).
 */
function generateNoteId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `note_${crypto.randomUUID()}`;
  }
  // Fallback for older runtimes.
  return `note_${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}`;
}

/**
 * Read the persisted index of note ids from storage.
 */
function readIndex(storage) {
  const raw = storage.get(INDEX_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Persist the index of note ids to storage.
 */
function writeIndex(storage, ids) {
  storage.set(INDEX_KEY, JSON.stringify(ids));
}

/**
 * Create and persist a text note.
 *
 * Input rules:
 *   - noteType: required; must be "TYPE_NOTE" (anything else is rejected).
 *   - title:    optional string.
 *   - body:     required rich text. An empty draft — body empty/null AND
 *               title empty/null — is rejected (Keep discards empty drafts).
 *
 * State rules:
 *   - note is persisted under `keep_note_<noteId>` and added to the index.
 *   - dirty is false after save; synced is true (locally persisted).
 *   - createdAt / updatedAt timestamps are set.
 *
 * Output rules:
 *   - Returns a fully populated Note (noteId, noteType, title, body,
 *     isPinned=false, isArchived=false, color="default", dirty=false,
 *     synced=true, createdAt, updatedAt).
 *
 * @param {object} params
 * @param {string} params.noteType
 * @param {string} [params.title]
 * @param {string} [params.body]
 * @param {Storage} [params.storage]  defaults to MemoryStorage
 * @returns {Note}
 * @throws {ValidationError} when input rules are violated
 */
export function createNote({
  noteType,
  title = "",
  body = "",
  storage = new MemoryStorage(),
} = {}) {
  // --- Input rule: noteType must be TYPE_NOTE -----------------------------
  if (noteType === undefined || noteType === null || noteType === "") {
    throw new ValidationError(
      "INVALID_NOTE_TYPE",
      "noteType is required; must be 'TYPE_NOTE' for a text note"
    );
  }

  if (!KNOWN_NOTE_TYPES.has(noteType)) {
    throw new ValidationError(
      "INVALID_NOTE_TYPE",
      `Unknown noteType "${noteType}"; expected one of ${[...KNOWN_NOTE_TYPES].join(", ")}`
    );
  }

  if (noteType !== NOTE_TYPE_TEXT) {
    throw new ValidationError(
      "INVALID_NOTE_TYPE",
      `noteType "${noteType}" is not a text note; route to that note type's creator instead`
    );
  }

  // Normalize title/body to strings.
  const safeTitle = title == null ? "" : String(title);
  const safeBody = body == null ? "" : String(body);

  // --- Input rule: reject empty draft (no title AND empty body) ----------
  if (safeTitle.trim() === "" && safeBody.trim() === "") {
    throw new ValidationError(
      "EMPTY_DRAFT",
      "Cannot create an empty draft: provide a title or body content"
    );
  }

  // --- State: build + persist the note ------------------------------------
  const now = Date.now();
  const noteId = generateNoteId();

  const note = new Note({
    noteId,
    noteType: NOTE_TYPE_TEXT,
    title: safeTitle,
    body: safeBody,
    isPinned: false,
    isArchived: false,
    color: "default",
    dirty: false,
    synced: true, // persisted locally -> considered synced at rest
    createdAt: now,
    updatedAt: now,
  });

  // Persist under its id key and register in the index.
  storage.set(`keep_note_${noteId}`, JSON.stringify(note.toJSON()));

  const ids = readIndex(storage);
  if (!ids.includes(noteId)) {
    ids.push(noteId);
    writeIndex(storage, ids);
  }

  return note;
}
