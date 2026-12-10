// The names on disk, shared by the writer, the compactor and the reader. You don't need to change
// this file.
//
//   <root>/date=2026-03-14/part-00000.jsonl       a data file: one JSON event per line
//   <root>/date=2026-03-14/part-00001.jsonl.tmp   a file still being written: never read it
//   <root>/date=2026-03-14/_compaction.json       a compaction that has committed but not finished

/** An event. `at` is an ISO 8601 time with a Z or ±HH:MM offset. Other fields are kept as given. */
export type Event = { id: string; at: string; [field: string]: unknown };

export const MARKER = "_compaction.json";
export const TEMP_SUFFIX = ".tmp";

const PARTITION = /^date=(\d{4}-\d{2}-\d{2})$/;
const PART = /^part-(\d{5})\.jsonl$/;

/** "2026-03-14" -> "date=2026-03-14" */
export function partitionName(date: string): string {
  return `date=${date}`;
}

/** The date in a partition folder's name, or null when the name isn't a partition. */
export function partitionDateOf(name: string): string | null {
  const m = PARTITION.exec(name);
  return m && isCalendarDate(m[1]!) ? m[1]! : null;
}

/** 7 -> "part-00007.jsonl" */
export function partFileName(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 99999) throw new RangeError(`bad part number ${n}`);
  return `part-${String(n).padStart(5, "0")}.jsonl`;
}

/** "part-00007.jsonl" -> 7; anything else (a .tmp file, the marker) -> null. */
export function partNumber(name: string): number | null {
  const m = PART.exec(name);
  return m ? Number(m[1]) : null;
}

/** True for a real date written as YYYY-MM-DD ("2026-02-30" is false). */
export function isCalendarDate(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const d = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === text;
}
