# Browser import

## Import 3.0 (Chromium port)

Import now uses one two-pane dialog in Settings → Profiles and data → Import data.

**Where to start**
- Settings card:
  - «Из другого браузера» opens the dialog;
  - «Из файла» opens the dialog on the file sources;
  - the card shows the last import (date, source, number added).
- The bookmarks panel menu «Импортировать закладки…» opens the same dialog on «Закладки из HTML»:
  `sonectOpenSettingsSurface('profiles','importHtml')`.
  The old JavaScript bookmark importer in `navigation.js` is gone.
- First run: the import step is inline, with no separate step 3.
  - Detected browsers are listed and the first one is marked as a suggestion, but nothing is selected until the user clicks.
  - After a click, the data chips show real counts.
  - Import runs in place, with per-category progress and a result.
  - A link opens the full dialog for files and other profile folders.

**Dialog**
- Left pane, sources:
  - detected browser profiles, grouped by browser;
  - «Другая папка профиля…»: the existing portable-profile picker, Firefox included;
  - files: bookmarks HTML, passwords CSV, open-tabs HTML.
- Right pane: one switch per category, with the real count, or the reason it is unavailable:
  - nothing to import;
  - the browser is open and the file is locked;
  - a protected session;
  - not supported.
- When `running` is reported, a «Проверить снова» banner asks the user to close the source browser.
- Passwords from Chromium-family browsers stay CSV-only. «Выбрать CSV…» attaches a CSV to the same run, sent as `passwordsFile`.
- Footer: destination profile (or a new profile), Cancel, Import.
- Progress view: polls `browser.import.progress` every 400 ms and shows waiting / running / done per category. Cancel keeps the data already written.
- Result view: totals (Добавлено / Уже было / Ошибки), a line per category, and «Повторить» for a failed category.
- The last result is saved in `localStorage['sonect.lastImport']`.
- The dialog is built with DOM APIs only (no innerHTML; Trusted Types stay enforced).

**Native API** (`soulu_message_handler.cc`)

`browser.import.capabilities` returns, for Chromium-family profiles:
`{bookmarks|history|autofill|tabs: {status: available|not_found|blocked, count?, reason?}, passwords: {status: csv}, preferences: {status: unsupported}, running}`.
- History and autofill are counted from a private copy of the database.
- `running` is true when `lockfile` exists in the profile or its User Data folder.
- Other sources report `available` / `unsupported` per category.

`browser.import.run` returns `{status: ok|partial|error|cancelled, categories: {key: {status, imported, skipped, failed, message}}}`.
- One run can combine:
  - a browser profile with an attached password CSV;
  - Firefox with its session tabs;
  - any file source.
- Writes from Chromium's out-of-process importer (Firefox, HTML bookmarks) go through `SonectProfileWriter`, so they are counted and deduplicated the same way as Sonect's own Chromium readers.

`browser.import.progress` returns `{completedCategories, running, categories}`, where `categories` holds the per-category report written so far.

**Duplicates**
- Bookmarks are merged into the existing bookmarks bar. There is no «Imported from» folder.
  - A URL with the same title in the same folder is skipped.
  - Folders with the same name are reused.
- History: a URL is skipped when Sonect already has an equal or later last visit.
- Passwords (CSV): existing entries win; conflicts are counted as skipped.
- Autofill: values are updated in place, and repeats are not counted as skipped.
- Tabs: URLs already open in the destination window are skipped. The limit is 500 tabs per file.

**Not imported:** cookies, extensions, payment data, and protected Chromium passwords (use a CSV export).

**Test hook.** With the environment variable `SONECT_IMPORT_TEST_ROOT` set:
- discovery scans only that folder (for both Local and Roaming locations) and skips the ImporterList (Firefox) entries;
- `browser.import.file` accepts `{kind, path}` for a file inside the folder, with no file dialog.

`scripts/test-browser-import-native.py <chrome.exe>`:
- builds a synthetic Chrome profile (5 bookmarks, 12 history rows, 4 autofill values) plus HTML and CSV files;
- starts an isolated Sonect off-screen;
- checks counts, progress, results, repeat runs (everything skipped), HTML bookmarks, tabs, and lockfile detection.

---

# History: Browser Import 2.0 (CEF version)

The sections below describe the earlier CEF implementation. They are kept for reference.


## Compact UI revision

The Comet references are used for interaction structure only. Import now opens a
single compact Settings 2.0 dialog, with From, To, category checkboxes, Cancel and
Import. No browser/profile/category wizard pages or confirmation dialogs remain.
Every discovered source profile is one dropdown option; HTML, password CSV and
custom profile-folder selection are options in the same dropdown. Browser profiles
are probed only after an explicit source selection. A stale probe cannot replace
the latest selected source. Source/target selections are locked during execution
and remain visible in the compact result.

Available categories use 16px square checkboxes. Browser sources show bookmarks,
history, passwords, autofill and tabs, with concise reasons for unavailable items.
Additional categories appear only when a source adapter actually supports them.
HTML sources offer bookmarks or open-tab URLs according to the selected source option; CSV sources offer only passwords and require
explicit selection plus consent. File pickers filter the chosen export format.
Cookies, payment data and unsupported extensions are not advertised. Progress,
cancellation and imported/skipped/error totals appear inside the same dialog.

45 targeted UI/parser checks passed with a labeled synthetic adapter, covering the
dropdowns, deferred profile creation, a creation error, explicit destinations,
stale probes, picker cancellation, CSV consent, partial results, dark/narrow layouts
and no external requests. The main review window measures 440 × 519 pixels including
the demonstration label. These checks do not execute C++ or verify real imports.

## Discovery and adapters

The new Settings flow uses `browser.import.catalog`, separate from legacy password
discovery. Bounded standard profile-directory enumeration and Firefox profiles.ini
identify real profiles; no disk-wide recursion occurs. Local State info_cache is
read only for display names. Login stores are not inspected during discovery.
App Paths and known executable locations also identify installed browsers with no
accessible profiles. Ambiguous executable names do not identify another browser.
Opera root profiles and Default profiles have distinct catalog IDs.

| Source | Profile detection | Bookmarks reader | History reader | Passwords |
| --- | --- | --- | --- | --- |
| Chrome | LocalAppData, Local State, Default/Profile N | Chromium JSON tree | History visits + urls | Windows DPAPI / v10-v11 AES; CSV fallback |
| Edge | LocalAppData, Local State, Default/Profile N | Chromium JSON tree | History visits + urls | Windows DPAPI / v10-v11 AES; CSV fallback |
| Brave | LocalAppData, Local State, Default/Profile N | Chromium JSON tree | History visits + urls | Windows DPAPI / v10-v11 AES; CSV fallback |
| Opera | AppData, root or Default/Profile N | Chromium JSON tree | History visits + urls | Windows DPAPI / v10-v11 AES; CSV fallback |
| Opera GX | AppData, root or Default/Profile N | Chromium JSON tree | History visits + urls | Windows DPAPI / v10-v11 AES; CSV fallback |
| Vivaldi | LocalAppData, Local State, Default/Profile N | Chromium JSON tree | History visits + urls | Windows DPAPI / v10-v11 AES; CSV fallback |
| Yandex | LocalAppData, Local State, Default/Profile N | Chromium JSON tree | History visits + urls | Windows DPAPI / v10-v11 AES; CSV fallback |
| Chromium | LocalAppData, Default/Profile N | Chromium JSON tree | History visits + urls | Windows DPAPI / v10-v11 AES; CSV fallback |
| Firefox | AppData, profiles.ini relative/absolute paths | Places tree, positions, roots | Places individual visits | Installed Firefox NSS; CSV for protected records |
| Custom/portable | Explicit local profile-folder picker | Recognized Chromium/Places format | Recognized History/Places format | Windows DPAPI / v10-v11 AES; CSV fallback |

These are implemented adapter paths, **not verified compatibility claims for every
current browser version**. Capabilities are probed for the selected source, with
available/not found/action required/unsupported/blocked states. Counts are
reported after reading the selected data; capability probes read only headers. A locked database is reported as unavailable, with a retry instruction.
The custom picker accepts a profile directory or an enclosing User Data/Profiles tree.

Autofill and open-tab URLs have native readers described below. Separate favicon
databases, foreign preferences, downloads and extensions are unsupported. Cookies,
authentication tokens, payment data and extension executables are excluded. Safe
PNG/ICO data-URL icons in HTML exports can accompany bookmarks.

## Storage and privacy

Readers normalize data; there is no parallel imported-data store. Bookmark merges
use the existing bookmarks.json writer and publish updated lists to browser
windows. Existing rows survive; folder/title/URL/parent identities prevent repeat
imports while retaining the same URL at different locations. Imports do not mark
bookmarks as Home favorites. The older bookmark-file UI now also deduplicates by
folder, title and URL rather than by URL alone.

History uses HistoryStore, the current visit database and views. Exact URL/time
matches are skipped in a transaction. Chromium's 1601 epoch is subtracted in integer
microseconds before conversion to Soulu's Unix milliseconds; Firefox uses Unix
microseconds. Implausible timestamps and unsupported URL schemes are skipped.

CSV credentials go directly to PasswordVault (the existing user-scope DPAPI
storage), never to renderer previews or settings. The whole CSV is validated
before writes. UTF-8/BOM, quoted commas, multiline fields and escaped quotes are
supported, with 20 MB / 20,000 row limits. Required headers are url (or origin),
username, password. Existing origin/username conflicts are skipped, not replaced.
Explicit renderer consent is revalidated in the native handler. The user's export
is retained. Browser profiles also use the existing DPAPI/AES-GCM and installed
Firefox NSS importer, now bound to the common discovered/portable source and
ImportControl. v20 App-Bound and primary-password protected records are skipped,
reported separately and require export from the original browser. No impersonation,
injection into another browser, elevation or protection bypass is used. Legacy
onboarding retains its separate protected-record count for compatibility.

Autofill reads Chromium Web Data form values and allowlisted address tokens
(address_type_tokens, previous local/contact token tables and known legacy tables).
Firefox reads formhistory.sqlite and the addresses array of autofill-profiles.json.
Names, emails, phones, addresses and ordinary form values are normalized to
field names / standard HTML autocomplete tokens. Payment tables, creditCards,
password/token/card-like field names and unrelated types are excluded. Target data
is a per-profile DPAPI-encrypted model, atomically saved after complete validation;
repeated name/value pairs are skipped and cancellation before commit writes nothing.
The model is consumed by the browser-owned “Fill from Soulu…” field menu, not
inert import-only JSON. It reads the field in an isolated world, offers matching
values in Soulu's native menu, and fills only the chosen field. Password choices
are restricted to the current origin. Disabled/read-only fields, autocomplete off,
new passwords, OTP and payment fields, cross-origin forms and incognito are excluded.
This adds explicit field-menu filling; automatic focus suggestions are not claimed.

Open tabs read Firefox Mozilla JSONLZ4 selected entries and Chromium SNSS v1/v3
Session files. Latest normal sessions are used; closed tabs/windows, private Firefox
windows/tabs, unsupported schemes and URL credentials are excluded. Only URLs are
transferred, never cookies, page state, sessionStorage or POST data. Known encrypted
SNSS versions are rejected with an actionable export fallback. An “Open tabs HTML
file…” source imports a user-exported bookmark HTML list as tabs instead of bookmarks.
Accepted URLs are opened as background tabs in the explicit target context, with
URL/profile deduplication across Soulu windows and a 500-tab cap. Pending reads are
cancelled before opening. No automatic decrypt of encrypted session files is claimed.

Local drive and reparse-point checks restrict sources. SQLite source files are
never opened as SQLite connections: read handles lock the database and WAL as a
set before a temporary copy. Only that private copy may perform WAL recovery or
create SHM. Browser credentials use their own locked private snapshot. Snapshot
cleanup is scoped to operation lifetime; passwords remain only in memory until
vault encryption, with input buffers wiped after CSV processing. There are no
import network calls or logging of source content.

Work runs on the file-background thread. Cancellation checks interrupt reader and
write loops. Bookmarks commit as a category through the existing atomic writer;
history and passwords preserve earlier successful writes on cancellation or
failure. No full rollback is claimed. Concurrent imports and conflicting bookmark,
credential or profile mutations are guarded across the current browser windows.

## Verification status

Completed local checks on the newly compiled Windows runtime:

Compatibility with every current version of Edge, Brave, Opera, Opera GX, Vivaldi,
Yandex, Chromium and Firefox has not been independently exercised using each
vendor's running browser. Discovery and format adapters have synthetic coverage;
unsupported/protected stores require a supported export. Real authenticated
Google/Ozon sessions, configured VPN connectivity and remaining physical desktop
acceptance must not be inferred from synthetic fixtures.

Run native checks with a newly built Soulu executable:

Schema references: [Mozilla Places](https://firefox-source-docs.mozilla.org/browser/places/index.html),
[Firefox history](https://firefox-source-docs.mozilla.org/browser/places/History.html),
[Chromium history types](https://chromium.googlesource.com/chromium/src/+/d9a8fa43a45782b61c2537577bb1d308ec27732a/components/history/core/browser/history_types.h).


## 1.0.70 discovery and live source fixes

The catalog includes registered Windows StartMenuInternet clients (both registry views), stable and preview channel profile roots, custom Chromium profile directory names, Firefox INI metadata with BOM/whitespace, and unregistered local Mozilla profiles. Chrome/Edge UserDataDir policies are included. Unknown registered products can be selected to choose their local Chromium/Mozilla profile folder. The folder picker also accepts an enclosing User Data or Profiles directory and returns each discovered profile.

Database sources are opened with read/write/delete sharing and shared byte-range locks while a private database/WAL/journal copy is made. Existing WAL-index writer/checkpoint/recovery bytes are locked using SQLite’s standard shared-lock protocol before copying, so concurrent SQLite transactions encounter a normal busy lock. Source locks are released before parsing or destination writes. An actively writing/exclusively locked source requires closing that browser and retrying; no processes are terminated. The source SQLite database is never opened by Soulu, checkpointed or supplied with new WAL/SHM files. App-bound encrypted passwords and unsupported encrypted sessions still require a browser export; no encryption bypass is attempted.
