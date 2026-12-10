// Compacts one partition's small files into as few files as possible, crash-safely.
// The README has every rule.
import { nodeFs, type Fs } from "./fs-port.ts";

export type CompactOptions = {
  /** The most events one file may hold: a whole number, 1 or more. */
  maxRowsPerFile: number;
  fs?: Fs;
};

export type CompactResult = {
  /** Part files in the partition before compacting (after finishing any earlier crashed run). */
  filesBefore: number;
  /** Part files in the partition afterwards. */
  filesAfter: number;
  /** Events in the partition. */
  rows: number;
};

/** Compacts the partition for `date` (YYYY-MM-DD) under `root`. */
export function compactPartition(
  root: string,
  date: string,
  options: CompactOptions,
): CompactResult {
  const fs = options.fs ?? nodeFs;
  throw new Error("compactPartition isn't built yet");
}
