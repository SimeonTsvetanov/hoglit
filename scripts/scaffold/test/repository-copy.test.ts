// What goes into a copy, and what a failed one leaves behind. commands.test.ts makes a whole one, of this repository:
// installing a made-up one would ask the network which pnpm to use, because only ours is pinned.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { copyRepository, listFiles } from "./repository-copy.ts";

describe("the copy of a repository", () => {
  let folder: string;
  let root: string;

  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), "copy-test-"));
    root = join(folder, "repository");
    mkdirSync(root);
  });

  afterEach(() => {
    rmSync(folder, { recursive: true });
  });

  it("has the files that are there, although Git still lists one that was deleted", () => {
    writeFileSync(join(root, "kept.ts"), "");
    writeFileSync(join(root, "deleted.ts"), "");
    spawnSync("git", ["init"], { cwd: root });
    spawnSync("git", ["add", "deleted.ts"], { cwd: root });
    rmSync(join(root, "deleted.ts"));
    expect(listFiles(root)).toEqual(["kept.ts"]);
  });

  it("leaves nothing behind when it cannot be made", () => {
    const copies = join(folder, "copies");
    mkdirSync(copies);
    vi.stubEnv("TMPDIR", copies); // where `tmpdir` looks from now on, so that a copy left behind is seen
    expect(() => copyRepository(root)).toThrow("A command ended with");
    expect(readdirSync(copies)).toEqual([]);
  });
});
