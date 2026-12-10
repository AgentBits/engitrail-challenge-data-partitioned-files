import { join } from "node:path";
import { expect, it } from "vitest";
import { nodeFs } from "../src/fs-port";
import {
  isCalendarDate,
  partFileName,
  partitionDateOf,
  partitionName,
  partNumber,
} from "../src/layout";
import {
  crashingFs,
  listTree,
  recordingFs,
  SimulatedCrash,
  withTempRoot,
} from "./support/fs-spies";

it("names partitions and part files", () => {
  expect(partitionName("2026-03-14")).toBe("date=2026-03-14");
  expect(partitionDateOf("date=2026-03-14")).toBe("2026-03-14");
  expect(partitionDateOf("date=2026-02-30")).toBeNull();
  expect(partitionDateOf("date=2026-3-14")).toBeNull();
  expect(partFileName(7)).toBe("part-00007.jsonl");
  expect(partNumber("part-00123.jsonl")).toBe(123);
  expect(partNumber("part-00123.jsonl.tmp")).toBeNull();
  expect(partNumber("_compaction.json")).toBeNull();
  expect(() => partFileName(100000)).toThrow(RangeError);
  expect(isCalendarDate("2028-02-29")).toBe(true);
  expect(isCalendarDate("2026-02-29")).toBe(false);
});

it("the real Fs writes, renames, lists and removes files", () => {
  withTempRoot((root) => {
    nodeFs.mkdir(join(root, "a", "b"));
    nodeFs.writeFile(join(root, "a", "b", "x.tmp"), "hello\n");
    nodeFs.rename(join(root, "a", "b", "x.tmp"), join(root, "a", "b", "x"));
    expect(nodeFs.readdir(join(root, "a", "b"))).toEqual(["x"]);
    expect(listTree(root)).toEqual({ "a/b/x": "hello\n" });
    nodeFs.remove(join(root, "a", "b", "x"));
    expect(nodeFs.exists(join(root, "a", "b", "x"))).toBe(false);
  });
});

it("the spy Fs records calls, and the crashing Fs tears a write in half", () => {
  withTempRoot((root) => {
    const { fs, calls } = recordingFs();
    fs.writeFile(join(root, "f"), "abcd");
    expect(fs.readFile(join(root, "f"))).toBe("abcd");
    expect(calls.map((c) => c.op)).toEqual(["writeFile", "readFile"]);

    const crashing = crashingFs(2);
    crashing.fs.writeFile(join(root, "g"), "1234");
    expect(() => crashing.fs.writeFile(join(root, "h"), "123456")).toThrow(SimulatedCrash);
    expect(listTree(root)).toEqual({ f: "abcd", g: "1234", h: "123" });
    expect(crashing.changes()).toBe(2);
  });
});
