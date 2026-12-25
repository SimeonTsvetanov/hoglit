// The body with a folder of the reader: over the memory body it keeps every promise of the kit, and what lies in the folder is
// never copied and never removed.
import type { BookFile, FilePlace } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { describe, expect, it, vi } from "vitest";
import { fileOfBlob } from "./file-of-blob.ts";
import { measureFile } from "./keep-file.ts";
import { createLinkedFiles } from "./linked-files.ts";
import { createMemoryDisk, createMemoryFiles } from "./memory-files.ts";
import type { StoredFilesPort } from "./port.ts";
import { STORED_FILES_KIT } from "./test/kit.ts";
import { createMemoryFilesBench } from "./test/memory-files-bench.ts";

/** A memory like `localStorage`, which a test can fill up. */
function createMadeUpMemory() {
  const kept = new Map<string, string>();
  return {
    kept,
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: vi.fn((key: string, value: string) => void kept.set(key, value)),
  };
}

const link = (copies: StoredFilesPort, folder = new Map<string, Blob>()) => {
  const memory = createMadeUpMemory();
  const openPlace = ({ address, size }: FilePlace): Promise<BookFile | undefined> => {
    const blob = folder.get(address);
    return Promise.resolve(blob?.size === size ? inFolder(address, blob) : undefined);
  };
  const files = createLinkedFiles({
    copies: { ...copies, measure: measureFile },
    openPlace,
    openMemory: () => memory,
  });
  return { files, memory, folder };
};

/** The file at an address of the folder, as `readFrom` gives it. */
function inFolder(address: string, blob: Blob): BookFile {
  const { size, read } = fileOfBlob(blob);
  return { size, read, place: { address, size } };
}

describe("files that have no place in a folder", () => {
  it.each(STORED_FILES_KIT)("the body $promise", { timeout: 30_000 }, async ({ run }) => {
    await run(createMemoryFilesBench((options) => link(createMemoryFiles(options)).files));
  });
});

describe("a file in the folder of the reader", () => {
  const text = new Blob(["In the woods"]);

  async function keepOne() {
    const disk = createMemoryDisk();
    const made = link(createMemoryFiles({ disk }), new Map([["/walden", text]]));
    const kept = valueOf(await made.files.keep(inFolder("/walden", text)));
    return { ...made, disk, ...kept };
  }

  it("is read from its place, without a copy", async () => {
    const { files, disk, fingerprint } = await keepOne();
    const file = valueOf(await files.open(fingerprint));
    if (file === undefined) throw new Error("The file in the folder did not open.");
    expect(new TextDecoder().decode(valueOf(await file.read(3, 6)))).toBe("the");
    expect(file).toMatchObject({ blob: undefined, place: { address: "/walden", size: 12 } });
    expect(disk.files.size).toBe(0);
    expect(valueOf(await files.countBytes())).toBe(0);
    expect(valueOf(await files.list())).toEqual([{ fingerprint, bytes: 12 }]);
  });

  it("is not there when it was moved, or when another one took its place", async () => {
    const { files, folder, fingerprint } = await keepOne();
    folder.set("/walden", new Blob(["Something else"]));
    expect(valueOf(await files.open(fingerprint))).toBeUndefined();
    folder.delete("/walden");
    expect(valueOf(await files.open(fingerprint))).toBeUndefined();
  });

  it("is found again when it comes from its new place", async () => {
    const { files, folder, fingerprint } = await keepOne();
    folder.delete("/walden");
    folder.set("/new/walden", text);
    await files.keep(inFolder("/new/walden", text));
    expect(valueOf(await files.open(fingerprint))?.place?.address).toBe("/new/walden");
  });

  it("is read from its other place when the reader has it twice and deletes one", async () => {
    for (const deleted of ["/walden", "/walden (1)"]) {
      const { files, folder, fingerprint } = await keepOne();
      folder.set("/walden (1)", text);
      await files.keep(inFolder("/walden (1)", text));
      folder.delete(deleted);
      expect(valueOf(await files.open(fingerprint))?.place?.address).not.toBe(deleted);
      expect(valueOf(await files.list())).toEqual([{ fingerprint, bytes: 12 }]);
    }
  });

  it("is found where the first trial version of the app has written its only place", async () => {
    const { files, memory, fingerprint } = await keepOne();
    const [key = ""] = memory.kept.keys();
    memory.kept.set(key, JSON.stringify({ [fingerprint]: { address: "/walden", size: 12 } }));
    expect(valueOf(await files.open(fingerprint))?.place?.address).toBe("/walden");
  });

  it("is read through only once, however often it comes", async () => {
    const { files, fingerprint } = await keepOne();
    const read = vi.fn<BookFile["read"]>();
    const again = { size: text.size, read, place: { address: "/walden", size: text.size } };
    expect(valueOf(await files.keep(again)).fingerprint).toBe(fingerprint);
    expect(read).not.toHaveBeenCalled();
  });

  it("stays in the folder when it is removed here", async () => {
    const { files, folder, fingerprint } = await keepOne();
    valueOf(await files.remove(fingerprint));
    expect(valueOf(await files.open(fingerprint))).toBeUndefined();
    expect(valueOf(await files.list())).toEqual([]);
    expect(folder.has("/walden")).toBe(true);
  });

  it("is read from the copy when there is one already", async () => {
    const { files } = link(createMemoryFiles(), new Map([["/walden", text]]));
    const { fingerprint } = valueOf(await files.keep(fileOfBlob(text)));
    valueOf(await files.keep(inFolder("/walden", text)));
    expect(valueOf(await files.open(fingerprint))?.blob).toBeDefined();
    expect(valueOf(await files.list())).toHaveLength(1);
  });

  it("is told when its place cannot be remembered", async () => {
    const { files, memory } = link(createMemoryFiles(), new Map([["/walden", text]]));
    memory.setItem.mockImplementation(() => {
      throw new DOMException("No room", "QuotaExceededError");
    });
    expect(await files.keep(inFolder("/walden", text))).toMatchObject({
      ok: false,
      error: { code: "STORAGE_FULL" },
    });
  });
});
