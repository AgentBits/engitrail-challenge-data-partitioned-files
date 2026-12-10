// Writes events into date partitions. The README has every rule.
import { nodeFs, type Fs } from "./fs-port.ts";
import type { Event } from "./layout.ts";

export type WriteOptions = {
  /** The most events one file may hold: a whole number, 1 or more. */
  maxRowsPerFile: number;
  fs?: Fs;
};

/**
 * Writes the events into new part files under `root`, one partition per UTC date, and returns
 * the files it wrote as "date=YYYY-MM-DD/part-NNNNN.jsonl", by date and then number.
 */
export function writeEvents(root: string, events: Event[], options: WriteOptions): string[] {
  const fs = options.fs ?? nodeFs;
  throw new Error("writeEvents isn't built yet");
}
