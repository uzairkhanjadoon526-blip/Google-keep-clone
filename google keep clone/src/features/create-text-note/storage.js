/**
 * Storage abstraction for create-text-note (Feature #1).
 *
 * Provides a small key/value store so the createNote logic stays decoupled
 * from any single persistence mechanism. Two implementations ship here:
 *
 *  - MemoryStorage  : in-memory Map. Default for tests / non-browser envs.
 *  - LocalStorageStorage : wraps window.localStorage for browser use.
 *
 * Every note is stored under the key `keep_note_<noteId>` as a JSON string.
 * An index of all note ids is kept under `keep_note_index` so callers can
 * list saved notes without scanning every key.
 */

/** Shape of a persisted note. */
export class Note {
  constructor({
    noteId,
    noteType = "TYPE_NOTE",
    title = "",
    body = "",
    isPinned = false,
    isArchived = false,
    color = "default",
    dirty = false,
    synced = false,
    createdAt = Date.now(),
    updatedAt = Date.now(),
  } = {}) {
    this.noteId = noteId;
    this.noteType = noteType;
    this.title = title;
    this.body = body;
    this.isPinned = isPinned;
    this.isArchived = isArchived;
    this.color = color;
    this.dirty = dirty;
    this.synced = synced;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
  }

  toJSON() {
    return {
      noteId: this.noteId,
      noteType: this.noteType,
      title: this.title,
      body: this.body,
      isPinned: this.isPinned,
      isArchived: this.isArchived,
      color: this.color,
      dirty: this.dirty,
      synced: this.synced,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }

  static fromJSON(json) {
    const o = typeof json === "string" ? JSON.parse(json) : json;
    return new Note(o);
  }
}

/** Index key used to track all saved note ids. */
export const INDEX_KEY = "keep_note_index";

/** Base class all storages implement. */
export class Storage {
  constructor() {
    if (this.constructor === Storage) {
      throw new Error("Storage is abstract; use MemoryStorage or LocalStorageStorage");
    }
  }
  /* get(key) -> string | null */
  get() {
    throw new Error("not implemented");
  }
  /* set(key, value) */
  set() {
    throw new Error("not implemented");
  }
  /* remove(key) */
  remove() {
    throw new Error("not implemented");
  }
}

/** In-memory Map storage. Safe for Node and tests. */
export class MemoryStorage extends Storage {
  constructor() {
    super();
    this._map = new Map();
  }
  get(key) {
    return this._map.has(key) ? this._map.get(key) : null;
  }
  set(key, value) {
    this._map.set(key, value);
  }
  remove(key) {
    this._map.delete(key);
  }
  /** Test-only: snapshot all keys. */
  keys() {
    return [...this._map.keys()];
  }
}

/** window.localStorage-backed storage for browsers. */
export class LocalStorageStorage extends Storage {
  constructor() {
    super();
    if (typeof window === "undefined" || !window.localStorage) {
      throw new Error("LocalStorageStorage requires window.localStorage");
    }
    this._ls = window.localStorage;
  }
  get(key) {
    return this._ls.getItem(key);
  }
  set(key, value) {
    this._ls.setItem(key, value);
  }
  remove(key) {
    this._ls.removeItem(key);
  }
}
