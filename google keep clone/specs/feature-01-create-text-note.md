# Feature #1 — Create text note (title + body)

**Source:** REA trace of `com.google.android.apps.keep` v5.26.471.01.90 APK (static, `AndroidManifest.xml` + DEX string literals).  
**Scope:** Only text-note creation. Checklist/drawing/photo/audio notes are out of scope.

---

## REA trace (observed in APK)

| Element | Evidence |
|---|---|
| Entry intent | `android.intent.action.CREATE_NOTE` (manifest) |
| Note-type picker | `NoteTypePickerActivity`, `NoteTypePicker` |
| Main feed | `BrowseActivity` |
| Content provider authority | `content://com.google.android.keep/` (`KeepProviderImpl`) |
| Text fields | `title`, `body`, `content=` |
| Change tracking | `mContentChanged=`, `NoteEventTrackerImpl_title_dirty` |
| Database insert | `ContentValues`, SQLite `label_entry` table |
| Note-type constants | `EDIT_NOTE`, `OPEN_NOTE`, `TYPE_NOTE`, `new_note_` |
| Sync agent | `KeepSyncAdapterService`, `BULK_SYNC`/`FULL_SYNC` |

---

## Input rules

| Field | Type | Required | Rule |
|---|---|---|---|
| `noteType` | enum | Yes | Must be `TYPE_NOTE` (plain text). Not `TYPE_LIST`, drawing, photo, or audio. |
| `title` | string | No | Optional. If empty, Keep auto-derives a title from the body (first line / truncated text). Tracked via `title_dirty` event. |
| `body` | rich text | Yes | The note's main content. Setting it flips `mContentChanged = true`. |
| `sourceEntryPoint` | string | No | Optional creation source (e.g. shortcut, widget, voice action). Observed: `CREATE_NOTE_ENTRY_POINT_TRIGGERED`. |

### Valid input example
```json
{
  "noteType": "TYPE_NOTE",
  "title": "Meeting notes",
  "body": "1. Review Q3 plan\n2. Confirm attendees"
}
```

### Invalid input → rejected
- `noteType` is `TYPE_LIST` / drawing / photo / audio → wrong feature; route to that feature's creator instead.
- `body` is null/empty with no title → treated as empty draft; may be discarded on discard (observed `Null body`, `enableEmptyDraftAndEditFeedback`).

---

## State rules

| State | Rule |
|---|---|
| Local persistence | On save, the note is inserted into the local SQLite DB via `KeepProviderImpl` at `content://com.google.android.keep/`. Row identified by `noteId`. |
| Dirty flag | Any edit to `body` or `title` sets `mContentChanged = true`; the note is marked dirty for sync. |
| Sync | Dirty notes are picked up by `KeepSyncAdapterService` (`BULK_SYNC`/`FULL_SYNC`) and pushed to the cloud when online (`onoffline` → sync on reconnect). |
| Lifecycle states | `new_note_` → saved → (editable) → pinned / archived / trashed / deleted. Trash/restore observed via `API_TRASH`, `onDeleted`, `onRestore`. |
| Concurrency | Multi-instance supported (`PROPERTY_SUPPORTS_MULTI_INSTANCE_SYSTEM_UI`, `MultiInstanceLauncherActivity`); last-write-wins via sync. |

---

## Output rules

| Output | Rule |
|---|---|
| `noteId` | Returned on successful create; used for all subsequent edit/archive/delete operations. |
| Feed appearance | The new note appears in `BrowseActivity` (grid or list view, `GRID_VIEW`/`LIST_ITEM`). |
| Editability | Returned note can be opened via `EDIT_NOTE` / `OPEN_NOTE` and re-saved. |
| Optional actions | Pin (`IS_PINNED`/`is_pinned`), archive (`isArchive`), set color (`COLOR_RED`, `setColors`), add labels (`label_entry`). |
| Failure | If the provider or account is not signed in (`SIGNED_IN`/`signedout`), creation is blocked until account added (`SignInActivity`, `AccountChangeActivity`). |

### Valid output example
```json
{
  "noteId": "note_12345",
  "noteType": "TYPE_NOTE",
  "title": "Meeting notes",
  "body": "1. Review Q3 plan\n2. Confirm attendees",
  "isPinned": false,
  "isArchived": false,
  "color": "default",
  "dirty": false,
  "synced": true
}
```

---

## Non-goals (explicitly out of scope for Feature #1)

- Checklist items / `TASK_LIST`
- Drawing canvas / `SecureDrawingActivity`
- Photo attachment / `ADD_PHOTO`, `GalleryActivity`
- Audio recording / `VoiceActionActivity`, `NEW_AUDIO`
- Reminders (`REMINDERS`)
- Sharing / collaborators (`API_SHARE`, `is_shared`)
- Labels CRUD (`label_entry` read-only association here)
- Export to Docs / Takeout (`DocsExportService`)
