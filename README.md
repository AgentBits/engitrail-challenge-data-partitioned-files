# EngiTrail data challenge: Date-partitioned event files

A practice challenge from the [EngiTrail](https://engitrail.com) data track. Level: **Advanced**.
Interview type: **coding**.

## The problem

A delivery app sends its click and order events to a small data lake: plain JSON-lines files in a
folder tree, one folder per day. Today it's one folder full of files, so the "yesterday" dashboard
opens every file the company has ever written. The streaming job also writes a tiny file every few
minutes, so a busy day ends up as hundreds of files of a few rows each. Last month someone merged a
day's small files by hand, the laptop went to sleep halfway, and the day's numbers came out doubled.

Build the three parts of a date-partitioned store. Every file-system call goes through the `Fs`
in `options.fs` (default `nodeFs` from `src/fs-port.ts`), never `node:fs` directly, so tests can
count what you open and crash you halfway through a write. `src/layout.ts` has the names and
helpers; `test/support/fs-spies.ts` has the spies the tests use (use them in your own tests).

### The layout

```
<root>/date=2026-03-14/part-00000.jsonl
<root>/date=2026-03-14/part-00001.jsonl
<root>/date=2026-03-15/part-00000.jsonl
```

- An event is an object with an `id` and an `at` time; any other fields are kept exactly as given.
  Each line of a part file is `JSON.stringify(event)` followed by `\n`.
- An event belongs to the **UTC date** of its `at`. `at` is ISO 8601 with seconds, optional
  fractions and a `Z` or `±HH:MM` offset: `2026-03-14T23:30:00-05:00` is in `date=2026-03-15`.
- Part files are numbered with five digits. A file, once written, is never changed: new rows go into
  new files.
- Only names matching `part-NNNNN.jsonl` are data. A file ending in `.tmp` is being written (or was
  left by a crash) and is never read. `_compaction.json` marks a compaction in progress (below).

### 1. `partitionDate(at)` in `src/partition.ts`

Returns the UTC date (`YYYY-MM-DD`) of an event time. Throws an `Error` for anything else: no
offset, a space instead of `T`, a date or time that doesn't exist (`2026-02-30`, `24:00:00`), an
offset that isn't `±HH:MM`, or a value that isn't a string.

### 2. `writeEvents(root, events, { maxRowsPerFile, fs })` in `src/writer.ts`

- Groups the events by partition date and writes each group, in input order, into new files of at
  most `maxRowsPerFile` rows, each filled before the next starts.
- New files in a partition are numbered after the highest part number already there (from `00000`
  in a new partition), so nothing is ever overwritten.
- Writes each file under a temp name (`part-00003.jsonl.tmp`) and then renames it, so a crash never
  leaves a half-written part file.
- Checks everything first: a bad `at` on any event, a `maxRowsPerFile` that isn't a whole number of
  at least 1, or a target partition with an unfinished compaction (an `_compaction.json`) throws
  before anything is written. The error for an unfinished compaction names the folder
  (`date=2026-03-14`).
- Returns the files written as `date=YYYY-MM-DD/part-NNNNN.jsonl`, by date and then number. No
  events: returns `[]` and creates nothing.

### 3. `compactPartition(root, date, { maxRowsPerFile, fs })` in `src/compact.ts`

Rewrites one partition's part files into as few files as possible: `ceil(rows / maxRowsPerFile)`,
each full except the last, with every row exactly once and in the same order (by file number, then
line). New files are numbered after the highest old one. Returns
`{ filesBefore, filesAfter, rows }`.

- Already compact (no more files than needed, and none over the limit): change nothing at all.
  A file over the limit (written with a bigger limit) is split.
- A partition that doesn't exist: change nothing and return zeros. A bad `date` or limit throws.
- **It must survive a crash at any point.** If the process dies after any single change (a file
  written, even halfway; a rename; a delete), running `compactPartition` again must finish the job
  with no row lost or repeated. A reader in between must either get every row exactly once or
  throw an error naming the partition; never a wrong answer.

A protocol that works (you may use another if it meets the same rules):

1. Finish any committed compaction (step 3 below) left by an earlier crash, then delete leftover
   `.tmp` files.
2. Write each new file under its temp name. A crash here leaves only temps, which the next run
   deletes.
3. **Commit:** write `_compaction.json` (temp name, then rename) listing the old files it replaces
   and the new ones it creates. Then rename each new file to its real name, delete each old file,
   and delete the marker. Every one of these steps must be safe to repeat.

### 4. `readEvents(root, { from, to }, { fs })` in `src/reader.ts`

- Returns every event in the partitions from `from` to `to` (UTC dates, both included), ordered by
  date, then file number, then line.
- **Partition pruning:** decide which folders to open from their names alone. A read never lists or
  opens anything inside a partition outside the range, so a one-day query opens one folder.
- Skips anything that isn't a `date=YYYY-MM-DD` folder of a real date, and anything inside one that
  isn't a `part-NNNNN.jsonl` file. A missing root returns `[]`.
- A partition in range with an `_compaction.json` throws an error naming it (`date=2026-03-14`).
- A `from` or `to` that isn't a real `YYYY-MM-DD` date, or `from` after `to`, throws.

## Constraints

- Use only Node's built-ins; no packages. All file access goes through `options.fs`.
- Don't change `src/fs-port.ts`, `src/layout.ts`, `test/` or the visible tests.
- Never change or append to an existing part file; new rows always go into new files.
- `writeFile` isn't atomic and `rename` is: a file a reader may see must appear by rename.
- Old files are deleted only after the new ones are committed.
- No real clock and no randomness: names and contents depend only on the inputs and what's on disk.

## Done means

- Events land in the right UTC `date=` folder, in input order, in files of at most
  `maxRowsPerFile`, numbered after existing ones, with nothing overwritten; bad input writes nothing.
- Compaction leaves as few files as possible with every row once and in order, splits oversized
  files, and changes nothing when the partition is already compact.
- A crash at any single change during a write or a compaction never leaves a torn part file, a lost
  row or a repeated row once compaction is run again, even if that re-run crashes too.
- Readers and writers refuse a partition with an unfinished compaction.
- A read returns its range in order and opens only the folders in that range.
- The starter tests and the template's own tests pass, and `npm run typecheck` is clean.

## Getting started

New to this? You need [Node.js](https://nodejs.org) 22.18 or newer. Then:

```sh
npm ci
npm test            # the starter tests fail until you build the writer, compactor and reader
npm run typecheck
```

1. On GitHub, click **Use this template** to make your own copy of this repository.
2. In EngiTrail, open the challenge and connect your copy.
3. Plan your approach on the challenge's Plan board, then build it on the branch EngiTrail
   creates and open a pull request.

When you submit, EngiTrail runs these tests plus extra checks of the same rules on the commit you
submit. Their code isn't shown, so build to the rules above rather than to the tests.
