// What the kit cannot try on a device: a copy that ends, and what is left of it cannot be removed.
import { describe, expect, it } from "vitest";
import { type FileFolder, keepFile, type UnfinishedFile } from "./keep-file.ts";
import { refusalError } from "./test/bench.ts";
import { sourceOf } from "./test/made-up-files.ts";

/** Makes a folder in which nothing can be removed. */
function folderWith(file: Pick<UnfinishedFile, "append" | "moveUnlessThere">): FileFolder {
  const remove = () => Promise.reject(refusalError("blocked"));
  return { begin: () => Promise.resolve({ ...file, remove }) };
}

const SOURCE = sourceOf(new Uint8Array(3));

describe("keepFile, when what was written cannot be removed", () => {
  it("still says that the disk is full", async () => {
    const folder = folderWith({
      append: () => {
        throw refusalError("full");
      },
      moveUnlessThere: () => Promise.resolve(true),
    });
    expect(await keepFile(folder, SOURCE)).toMatchObject({
      ok: false,
      error: { code: "STORAGE_FULL" },
    });
  });

  it("still answers with the file when the same bytes are there already", async () => {
    const folder = folderWith({
      append: (piece) => piece.length,
      moveUnlessThere: () => Promise.resolve(false),
    });
    expect(await keepFile(folder, SOURCE)).toMatchObject({ ok: true, value: { bytes: 3 } });
  });
});
