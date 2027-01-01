# Run Guide — rename_organize.py

**Requirements:** Python 3.9 or newer. Standard library only — no pip installs, no network access, no accounts. Works on Windows, macOS and Linux. All sample files are fictional sample data.

## 1. Look at what you have

```
sample-deliverable/
  rename_organize.py         the script
  convention.json            every rule: clients, types, template, sort folders
  build_fixture.py           rebuilds sample-inbox with deterministic dates (optional)
  sample-inbox/              27 fictional messy files to try the script on
  dry-run-preview.txt        the generated preview for sample-inbox
  undo-log-sample.csv        the undo log from a real apply run on a temp copy
  naming-convention.md       the naming rules in plain language
  run-guide.md               this guide
  tests/test_rename_organize.py  26 automated tests
```

Open a terminal in `sample-deliverable/`.

## 2. Dry run first (default — nothing changes)

```bash
python3 rename_organize.py --config convention.json --source sample-inbox
```

The script scans `sample-inbox`, prints the full plan and exits without creating, moving or renaming anything. To save the same report to a file:

```bash
python3 rename_organize.py --config convention.json --source sample-inbox --report dry-run-preview.txt
```

What to check in the preview:

- **Planned renames and moves** — each source file, its `[RENAME+MOVE]` action, the target path, the detected date/client/type/description and any flags.
- **Skipped files** — protected, hidden, system and duplicate files with the reason.
- **Edge-case summary** — counts of duplicates, name conflicts, missing client matches, missing dates and default types.

The committed `dry-run-preview.txt` shows the expected result for the shipped sample: 27 files scanned, 21 planned renames/moves, 6 skipped (1 duplicate, 5 protected/hidden/system), 1 name conflict resolved with `__2`, 2 files with no client match, 3 files dated from their modified date, 1 default type.

## 3. Apply on a copy

Never test on the only copy of a folder. Copy the folder first, then run with `--apply` and an explicit undo log:

```bash
cp -r sample-inbox /tmp/my-inbox
python3 rename_organize.py --config convention.json --source /tmp/my-inbox --dest /tmp/my-sorted --apply --log /tmp/my-undo-log.csv
```

Output:

```
Applied: 21 file(s) moved or renamed, 6 skipped, 0 error(s).
Undo log: /tmp/my-undo-log.csv
```

What happens during apply:

1. Target folders are created as needed (`<dest>/<client>/<type>/`).
2. Each planned file is moved with `shutil.move`; nothing is copied, so no duplicate data is left behind.
3. The undo log CSV is written row by row as files move, so a crash still leaves a usable log. Columns: `timestamp, action, original_path, new_path, size_bytes, sha256, note`.
4. Any target that already exists is checked again at apply time: identical content is skipped, different content is never overwritten.

## 4. Undo

```bash
python3 rename_organize.py --undo /tmp/my-undo-log.csv
```

The script replays the log in reverse, moves each file back to its original path and removes empty folders it created. It refuses to overwrite a file that appeared at an original path with different content and reports it as an error instead. Output: `Undo complete: 21 restored, 0 skipped, 0 error(s).`

## 5. Configure for a client

Edit `convention.json` — no code changes needed:

| Key | What it controls |
| --- | --- |
| `filename_template` | Token order, e.g. `{date}_{client}_{type}_{description}{ext}` |
| `date_format` | Output date format, default `%Y-%m-%d` |
| `numeric_date_order` | `mdy` (US) or `dmy` for ambiguous `04-05-2026` names |
| `sort_folders` | Folder levels: any of `client`, `type`, `year`, `month`, `date` |
| `missing_date` | `mtime` (use modified date and flag) or `undated` |
| `destination_root` | Default destination when `--dest` is not passed |
| `unassigned_client`, `default_type`, `default_description` | Fallbacks for unmatched files |
| `max_description_length` | Truncation limit for the description slug |
| `recursive` | `true` to include subfolders; `--no-recursive` overrides per run |
| `duplicate_policy` | `skip` (identical files are skipped; conflicts get a suffix) |
| `conflict_suffix` | Suffix pattern, default `__{n}` |
| `protected_prefixes`, `protected_dirs`, `system_files` | Files and folders never moved |
| `clients` | List of `{ "name": "...", "aliases": ["..."] }` |
| `types` | Ordered list of `{ "name": "...", "keywords": [...], "extensions": [...] }` |

After editing, always run a dry run and read the preview before applying.

## 6. CLI reference

```
python3 rename_organize.py --config convention.json --source <folder> [options]

--config PATH       convention JSON (default: convention.json)
--source PATH       folder with the messy files
--dest PATH         destination root (default: destination_root from the config)
--report PATH       write the dry-run preview report to a text file
--apply             execute the plan and write the undo log (otherwise dry run)
--log PATH          undo log CSV (default: undo-log.csv next to the destination root)
--undo LOG_CSV      reverse the moves recorded in a log and exit
--no-recursive      only process files directly inside the source folder
--quiet             print only the summary
--version           print the version
```

Exit codes: `0` on success, `1` when any file could not be moved or undone. Argument and config errors print a clear message and exit non-zero.

## 7. Run the tests

```bash
python3 -m unittest discover -s tests -v
```

The suite has 26 tests covering:

- date formats (ISO, compact, US/day-first numeric, month-name, day-first, invalid dates)
- slug and normalization helpers
- longest-alias client matching and keyword-before-extension type matching
- dry run changing nothing
- apply + undo round trip with content verification and empty-folder cleanup
- identical duplicate skipped instead of overwritten
- same-name different-content conflict resolved with `__2`
- existing destination file never overwritten
- protected, hidden and system files skipped
- missing date and missing client fallbacks, plus `undated` mode
- uppercase extension lowercasing and empty-description default
- alternate sort order (`year/type`) and `--no-recursive`
- report file output and the shipped sample fixture counts
- undo refusing to overwrite a different file at the original path

## 8. Troubleshooting

| Symptom | Fix |
| --- | --- |
| `error: config file not found` | Pass `--config path/to/convention.json` or run from the folder that contains it. |
| A file went to `unassigned/` | Add the client's name or an alias to `clients` in `convention.json`, then re-run. |
| A file got the wrong type | Reorder `types` or adjust `keywords` / `extensions`; keywords are checked before extensions. |
| A file got `document` as its description | Everything in the name was a date, client or type keyword. Rename the source with a descriptive word or accept the default. |
| An undated file has today's date | Its modified date was used. Set `"missing_date": "undated"` or put the date in the file name. |
| Undo reports `original path is occupied by a different file` | Move the new file out of the way manually, then re-run `--undo`. The script will not overwrite it. |
| A file is skipped as protected | It starts with `_` or `~$`, is hidden, is listed in `system_files`, or sits in a protected folder. Adjust the config if that was not intended. |

## 9. Safety notes

- Dry run is the default; `--apply` is required to change anything.
- Keep a backup of the folder before applying, especially on a real client folder.
- Keep the undo log until you have checked the result.
- The script only reads file names, paths, sizes, modified dates and content hashes. It does not open documents, upload anything or connect to any account.
