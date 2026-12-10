// Every file-system call your code makes goes through an Fs, so tests can count what you open
// and simulate a crash in the middle of a write. You don't need to change this file.
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";

export interface Fs {
  /** The names (not paths) in a folder. Throws if the folder doesn't exist. */
  readdir(dir: string): string[];
  /** True when a file or folder exists at the path. */
  exists(path: string): boolean;
  readFile(path: string): string;
  /** Creates or replaces a file. Not atomic: a crash can leave half of it written. */
  writeFile(path: string, text: string): void;
  /** Moves a file to a new name in one step, replacing what was there. Atomic. */
  rename(from: string, to: string): void;
  /** Deletes a file. */
  remove(path: string): void;
  /** Creates a folder and any missing parents; fine if it's already there. */
  mkdir(dir: string): void;
}

/** The real file system. */
export const nodeFs: Fs = {
  readdir: (dir) => readdirSync(dir).sort(),
  exists: (path) => existsSync(path),
  readFile: (path) => readFileSync(path, "utf8"),
  writeFile: (path, text) => writeFileSync(path, text),
  rename: (from, to) => renameSync(from, to),
  remove: (path) => rmSync(path),
  mkdir: (dir) => {
    mkdirSync(dir, { recursive: true });
  },
};
