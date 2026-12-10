// Reads the events for a range of dates, opening only the partitions in that range.
// The README has every rule.
import { nodeFs, type Fs } from "./fs-port.ts";
import type { Event } from "./layout.ts";

export type DateRange = {
  /** The first UTC date, YYYY-MM-DD, included. */
  from: string;
  /** The last UTC date, YYYY-MM-DD, included. */
  to: string;
};

/** Every event in the partitions from `range.from` to `range.to`, by date, file and line. */
export function readEvents(root: string, range: DateRange, options: { fs?: Fs } = {}): Event[] {
  const fs = options.fs ?? nodeFs;
  throw new Error("readEvents isn't built yet");
}
