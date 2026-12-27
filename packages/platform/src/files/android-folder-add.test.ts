// Adding to the folder for books of the Android app, on a bridge that is made up. A real phone is asked in tests/e2e/android.
import { describe, expect, it, vi } from "vitest";
import { createBookFolder, type FolderBridge } from "./android-folder.ts";

const fileAt = (name: string) => ({ name, address: `/at/${name}`, size: 12, folder: "at" });

/** A phone whose reader picks these files, and whose folder takes them or does not. */
function createPhone(picked: readonly string[], { canWrite = true, failed = [] as string[] } = {}) {
  const phone = { canWrite, chooses: true };
  const nativePromise = vi.fn<FolderBridge["nativePromise"]>((_plugin, method) => {
    if (method === "choose") {
      phone.canWrite = phone.chooses;
      return Promise.resolve(phone.chooses ? { name: "Books", canWrite: true } : undefined);
    }
    if (method !== "add") return Promise.resolve({ name: "Books", files: picked.map(fileAt) });
    if (!phone.canWrite) return Promise.resolve({ canWrite: false });
    return Promise.resolve({ canWrite: true, files: picked.map(fileAt), failed });
  });
  const kept = new Map<string, string>();
  const memory = {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
    removeItem: (key: string) => void kept.delete(key),
  };
  return { folder: createBookFolder({ nativePromise }, () => memory), phone, nativePromise };
}

const namesOf = (files: readonly { readonly name: string }[]) => files.map(({ name }) => name);

describe("adding to the folder for books", () => {
  it("gives what was picked as it lies in the folder, whatever its ending, and says what the phone shows", async () => {
    const { folder, nativePromise } = createPhone(["sea.epub", "notes.txt"]);
    const { files } = await folder.add("Copying…");
    expect(namesOf(files)).toEqual(["sea.epub", "notes.txt"]);
    expect(files[0]?.place).toEqual({ address: "/at/sea.epub", size: 12 });
    expect(nativePromise).toHaveBeenCalledWith("Folder", "add", { notice: "Copying…" });
  });

  it("gives a file again that was settled before, and does not find it as new afterwards", async () => {
    const { folder } = createPhone(["sea.epub"]);
    const first = await folder.add("");
    first.settle(first.files);
    expect(namesOf((await folder.add("")).files)).toEqual(["sea.epub"]);
    expect((await folder.findNew()).files).toEqual([]);
  });

  it("names what could not be copied", async () => {
    const { folder } = createPhone(["sea.epub"], { failed: ["tide.m4b"] });
    expect((await folder.add("")).refused).toEqual([
      { name: "tide.m4b", error: { code: "FILE_NOT_READ" } },
    ]);
  });

  it("gives nothing when the window was closed", async () => {
    const { folder } = createPhone([]);
    const { files, refused } = await folder.add("");
    expect([files, refused]).toEqual([[], []]);
  });

  it("asks once more for a folder that was chosen for reading only, and then lets the reader pick", async () => {
    const { folder, nativePromise } = createPhone(["sea.epub"], { canWrite: false });
    expect(namesOf((await folder.add("")).files)).toEqual(["sea.epub"]);
    expect(nativePromise.mock.calls.map(([, method]) => method)).toEqual(["add", "choose", "add"]);
  });

  it("adds nothing when the reader does not give that folder again", async () => {
    const { folder, phone, nativePromise } = createPhone(["sea.epub"], { canWrite: false });
    phone.chooses = false;
    expect((await folder.add("")).files).toEqual([]);
    expect(nativePromise).toHaveBeenCalledTimes(2);
  });
});
