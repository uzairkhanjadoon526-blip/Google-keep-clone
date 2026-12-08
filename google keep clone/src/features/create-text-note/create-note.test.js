/**
 * Unit tests for Feature #1 — createNote (text note).
 *
 * Covers the three required scenarios:
 *   1. valid creation
 *   2. empty draft rejection
 *   3. wrong noteType rejection
 *
 * Runs with plain Node (no test framework): `node create-note.test.js`
 */

import assert from "node:assert/strict";
import {
  createNote,
  ValidationError,
  NOTE_TYPE_TEXT,
} from "./create-note.js";
import { MemoryStorage } from "./storage.js";

let passed = 0;
let failed = 0;

function section(name) {
  console.log(`\n### ${name}`);
}

function check(name, fn) {
  try {
    fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (err) {
    failed++;
    console.log(`  ✗ ${name}`);
    console.log(`      ${err.message}`);
  }
}

section("Valid creation");

check("returns a fully populated text note", () => {
  const storage = new MemoryStorage();
  const note = createNote({
    noteType: NOTE_TYPE_TEXT,
    title: "Meeting notes",
    body: "1. Review Q3 plan\n2. Confirm attendees",
    storage,
  });

  assert.strictEqual(note.noteType, NOTE_TYPE_TEXT);
  assert.strictEqual(note.title, "Meeting notes");
  assert.strictEqual(note.body, "1. Review Q3 plan\n2. Confirm attendees");
  assert.ok(note.noteId, "noteId must be set");
  assert.strictEqual(note.isPinned, false);
  assert.strictEqual(note.isArchived, false);
  assert.strictEqual(note.color, "default");
  assert.strictEqual(note.dirty, false);
  assert.strictEqual(note.synced, true);
  assert.ok(typeof note.createdAt === "number" && note.createdAt > 0);
  assert.ok(typeof note.updatedAt === "number" && note.updatedAt > 0);
  assert.ok(note.updatedAt >= note.createdAt);
});

check("persists the note to storage and indexes it", () => {
  const storage = new MemoryStorage();
  const note = createNote({
    noteType: NOTE_TYPE_TEXT,
    title: "Persist me",
    body: "body content",
    storage,
  });

  const raw = storage.get(`keep_note_${note.noteId}`);
  assert.ok(raw, "note must be persisted under keep_note_<noteId>");
  const stored = JSON.parse(raw);
  assert.strictEqual(stored.noteId, note.noteId);
  assert.strictEqual(stored.title, "Persist me");

  const index = JSON.parse(storage.get("keep_note_index"));
  assert.ok(index.includes(note.noteId), "noteId must be in the index");
});

check("title-only note is allowed (body empty but title present)", () => {
  const storage = new MemoryStorage();
  const note = createNote({
    noteType: NOTE_TYPE_TEXT,
    title: "Just a title",
    body: "",
    storage,
  });
  assert.strictEqual(note.title, "Just a title");
  assert.strictEqual(note.body, "");
});

section("Empty draft rejection");

check("rejects note with no title and empty body (EMPTY_DRAFT)", () => {
  const storage = new MemoryStorage();
  assert.throws(
    () => createNote({ noteType: NOTE_TYPE_TEXT, title: "", body: "", storage }),
    (err) => {
      assert.ok(err instanceof ValidationError);
      assert.strictEqual(err.code, "EMPTY_DRAFT");
      return true;
    },
    "should throw ValidationError EMPTY_DRAFT"
  );

  assert.strictEqual(storage.keys().length, 0, "nothing should be persisted");
});

check("rejects null body with null title (EMPTY_DRAFT)", () => {
  const storage = new MemoryStorage();
  assert.throws(
    () => createNote({ noteType: NOTE_TYPE_TEXT, title: null, body: null, storage }),
    (err) => err instanceof ValidationError && err.code === "EMPTY_DRAFT"
  );
});

section("Wrong noteType rejection");

check("rejects TYPE_LIST noteType (INVALID_NOTE_TYPE)", () => {
  const storage = new MemoryStorage();
  assert.throws(
    () =>
      createNote({
        noteType: "TYPE_LIST",
        title: "t",
        body: "b",
        storage,
      }),
    (err) => err instanceof ValidationError && err.code === "INVALID_NOTE_TYPE"
  );
});

check("rejects missing noteType (INVALID_NOTE_TYPE)", () => {
  const storage = new MemoryStorage();
  assert.throws(
    () => createNote({ title: "t", body: "b", storage }),
    (err) => err instanceof ValidationError && err.code === "INVALID_NOTE_TYPE"
  );
});

check("rejects unknown noteType (INVALID_NOTE_TYPE)", () => {
  const storage = new MemoryStorage();
  assert.throws(
    () =>
      createNote({
        noteType: "TYPE_PHOTO",
        title: "t",
        body: "b",
        storage,
      }),
    (err) => err instanceof ValidationError && err.code === "INVALID_NOTE_TYPE"
  );
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
