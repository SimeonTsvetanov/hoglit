// What a test cannot make a browser do: name a file and not give it, or hand over a picture as another browser does.
import { describe, expect, it } from "vitest";
import { readDrop } from "./read-drop.ts";

/** One thing in a drop, as the browser hands it to the page. */
interface DroppedItem {
  readonly kind?: "file" | "string";
  readonly entry?: { readonly name: string; readonly isDirectory: boolean } | null;
  readonly file?: File | null;
}

/** Plays what a browser hands over: the items, and the address when there is one. */
function dataOf(items: readonly DroppedItem[], address = ""): DataTransfer {
  const played = {
    getData: (type: string) => (type === "text/uri-list" ? address : ""),
    items: items.map(({ kind = "file", entry = null, file = null }) => ({
      kind,
      webkitGetAsEntry: () => entry,
      getAsFile: () => {
        if (entry?.isDirectory === true) throw new Error("A folder was asked for as a file");
        return file;
      },
    })),
  };
  return played as unknown as DataTransfer; // because Node has none, and these are all the parts that are read
}

const BOOK = new File(["I went"], "walden.epub");
const PICTURE = new File(["…"], "cover.png", { type: "image/png" });

/** Returns the names of the files, and the name and code of what was refused. */
function sort(data: DataTransfer) {
  const { files, refused } = readDrop(data);
  return {
    files: files.map(({ name }) => name),
    refused: refused.map(({ name, error }) => [name, error.code]),
  };
}

describe("readDrop", () => {
  it.each([
    ["without an entry, as from a phone", dataOf([{ file: BOOK }])],
    ["whose address is on the disk", dataOf([{ file: BOOK }], "file:///home/me/walden.epub")],
    ["beside a text", dataOf([{ kind: "string" }, { file: BOOK }])],
  ])("takes a file %s", (_, data) => {
    expect(sort(data)).toEqual({ files: ["walden.epub"], refused: [] });
  });

  it("refuses a picture that comes as a file with an address on the web", () => {
    const data = dataOf([{ file: PICTURE }], "https://example.com/cover.png");
    expect(sort(data)).toEqual({ files: [], refused: [["", "NO_FILE_DROPPED"]] });
  });

  it("knows a folder by its entry, and never asks for what is in it", () => {
    const data = dataOf([{ entry: { name: "Books", isDirectory: true } }, { file: BOOK }]);
    expect(sort(data)).toEqual({
      files: ["walden.epub"],
      refused: [["Books", "FOLDER_NOT_TAKEN"]],
    });
  });

  it.each([
    ["by its name", { name: "gone.epub", isDirectory: false }, "gone.epub"],
    ["without a name", null, ""],
  ])("refuses a file that the browser does not give, %s", (_, entry, name) => {
    expect(sort(dataOf([{ entry }]))).toEqual({ files: [], refused: [[name, "FILE_NOT_READ"]] });
  });
});
