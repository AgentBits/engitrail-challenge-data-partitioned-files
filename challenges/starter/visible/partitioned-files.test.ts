import { join } from "node:path";
import { expect, it } from "vitest";
import { compactPartition } from "../../../src/compact";
import type { Event } from "../../../src/layout";
import { readEvents } from "../../../src/reader";
import { writeEvents } from "../../../src/writer";
import { listTree, recordingFs, withTempRoot } from "../../../test/support/fs-spies";

const ev = (n: number, at: string): Event => ({ id: `e${n}`, at, kind: "click" });

it("writes a day's events into numbered part files of at most maxRowsPerFile", () => {
  withTempRoot((root) => {
    const events = [1, 2, 3, 4, 5].map((n) => ev(n, `2026-03-14T0${n}:00:00Z`));
    expect(writeEvents(root, events, { maxRowsPerFile: 2 })).toEqual([
      "date=2026-03-14/part-00000.jsonl",
      "date=2026-03-14/part-00001.jsonl",
      "date=2026-03-14/part-00002.jsonl",
    ]);
    const tree = listTree(root);
    expect(tree["date=2026-03-14/part-00002.jsonl"]).toBe(`${JSON.stringify(events[4])}\n`);
  });
});

it("compacting five small files leaves two with the same rows in the same order", () => {
  withTempRoot((root) => {
    const events = Array.from({ length: 8 }, (_, n) => ev(n, `2026-03-14T10:00:0${n}Z`));
    for (const slice of [
      [0, 1],
      [1, 3],
      [3, 4],
      [4, 6],
      [6, 8],
    ])
      writeEvents(root, events.slice(slice[0], slice[1]), { maxRowsPerFile: 10 });
    expect(compactPartition(root, "2026-03-14", { maxRowsPerFile: 4 })).toEqual({
      filesBefore: 5,
      filesAfter: 2,
      rows: 8,
    });
    expect(Object.keys(listTree(root))).toHaveLength(2);
    expect(readEvents(root, { from: "2026-03-14", to: "2026-03-14" })).toEqual(events);
  });
});

it("a one-day read opens only that day's folder", () => {
  withTempRoot((root) => {
    const events = [10, 11, 12, 13].map((d) => ev(d, `2026-03-${d}T12:00:00Z`));
    writeEvents(root, events, { maxRowsPerFile: 5 });
    const { fs, calls } = recordingFs();
    expect(readEvents(root, { from: "2026-03-12", to: "2026-03-12" }, { fs })).toEqual([events[2]]);
    const opened = calls.filter((c) => c.path !== root).map((c) => c.path);
    for (const path of opened) expect(path.startsWith(join(root, "date=2026-03-12"))).toBe(true);
  });
});
