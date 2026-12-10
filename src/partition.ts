// Which partition an event belongs to. The README has the rules.

/**
 * The UTC date (YYYY-MM-DD) of an event time such as "2026-03-14T23:30:00-05:00" (which is
 * "2026-03-15"). Throws an Error for anything that isn't a valid time with a Z or ±HH:MM offset.
 */
export function partitionDate(at: string): string {
  throw new Error("partitionDate isn't built yet");
}
