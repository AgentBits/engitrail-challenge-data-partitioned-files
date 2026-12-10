// Test helpers: a temp folder, an Fs that records what it's asked to open, and an Fs that
// "crashes" on a chosen change. Use them in your own tests too.
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { nodeFs, type Fs } from "../../src/fs-port.ts";

/** Runs fn with a fresh empty temp folder, then deletes the folder. */
export function withTempRoot<T>(fn: (root: string) => T): T {
  const root = mkdtempSync(join(tmpdir(), "partitioned-files-"));
  try {
    return fn(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

/** Every file under root as "relative/path" -> its text, sorted by path. */
export function listTree(root: string): Record<string, string> {
  const out: Record<string, string> = {};
  const walk = (dir: string) => {
    for (const name of readdirSync(dir).sort()) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else out[relative(root, path).split("\\").join("/")] = readFileSync(path, "utf8");
    }
  };
  walk(root);
  return out;
}

export type FsCall = { op: keyof Fs; path: string };

/** An Fs that passes every call to `inner` and records it (rename records its source path). */
export function recordingFs(inner: Fs = nodeFs): { fs: Fs; calls: FsCall[] } {
  const calls: FsCall[] = [];
  const fs: Fs = {
    readdir: (dir) => (calls.push({ op: "readdir", path: dir }), inner.readdir(dir)),
    exists: (path) => (calls.push({ op: "exists", path }), inner.exists(path)),
    readFile: (path) => (calls.push({ op: "readFile", path }), inner.readFile(path)),
    writeFile: (path, text) => (calls.push({ op: "writeFile", path }), inner.writeFile(path, text)),
    rename: (from, to) => (calls.push({ op: "rename", path: from }), inner.rename(from, to)),
    remove: (path) => (calls.push({ op: "remove", path }), inner.remove(path)),
    mkdir: (dir) => (calls.push({ op: "mkdir", path: dir }), inner.mkdir(dir)),
  };
  return { fs, calls };
}

export class SimulatedCrash extends Error {
  constructor(change: number) {
    super(`simulated crash at change ${change}`);
    this.name = "SimulatedCrash";
  }
}

/**
 * An Fs that counts changes (writeFile, rename, remove) and crashes on change number `crashAt`
 * (1 is the first): a crashing writeFile leaves the first half of its text in the file, a
 * crashing rename or remove does nothing. Then it throws a SimulatedCrash. Leave crashAt out to
 * only count.
 */
export function crashingFs(
  crashAt = Number.POSITIVE_INFINITY,
  inner: Fs = nodeFs,
): { fs: Fs; changes: () => number } {
  let changes = 0;
  const change = (torn?: () => void) => {
    changes++;
    if (changes === crashAt) {
      torn?.();
      throw new SimulatedCrash(changes);
    }
  };
  const fs: Fs = {
    ...inner,
    writeFile: (path, text) => {
      change(() => inner.writeFile(path, text.slice(0, Math.floor(text.length / 2))));
      inner.writeFile(path, text);
    },
    rename: (from, to) => {
      change();
      inner.rename(from, to);
    },
    remove: (path) => {
      change();
      inner.remove(path);
    },
  };
  return { fs, changes: () => changes };
}
