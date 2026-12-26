// The folder for books of the Android app, on a bridge that is made up. A real phone is asked in tests/e2e/android.
import { valueOf } from "@app/core/contracts/kit";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createBookFolder, type FolderBridge } from "./android-folder.ts";
import { openPlace } from "./file-at-place.ts";
import type { BookFolder } from "./port.ts";

const TEXT = "In the woods";

/** Answers for a part of the text, as Capacitor does. */
function serve(answer: (from: number, to: number) => Response): void {
  vi.stubGlobal("fetch", (_address: string, { headers }: { headers: { range: string } }) => {
    const [, from = "", to = ""] = /^bytes=(\d+)-(\d+)$/.exec(headers.range) ?? [];
    return Promise.resolve(answer(Number(from), Number(to) + 1));
  });
}

const partOf = (from: number, to: number, size = TEXT.length): Response =>
  new Response(TEXT.slice(from, to), {
    status: 206,
    headers: { "content-range": `bytes ${String(from)}-${String(to - 1)}/${String(size)}` },
  });

afterEach(() => {
  vi.unstubAllGlobals();
});

function createFolder(names: readonly string[]) {
  const inIt = { names, isChosen: true };
  const nativePromise = vi.fn<FolderBridge["nativePromise"]>((_plugin, method) => {
    if (method === "leave") inIt.isChosen = false;
    if (method === "choose") inIt.isChosen = true;
    if (!inIt.isChosen) return Promise.resolve();
    const files = inIt.names.map((name) => ({
      name,
      address: `/at/${name}`,
      size: TEXT.length,
      folder: "at",
    }));
    return Promise.resolve({ name: "Books", files });
  });
  const kept = new Map<string, string>();
  const memory = {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
    removeItem: (key: string) => void kept.delete(key),
  };
  const folder = createBookFolder({ nativePromise }, () => memory);
  return { folder, inIt, nativePromise };
}

const namesOf = (files: readonly { readonly name: string }[]) => files.map(({ name }) => name);

/** Does as if every new file had come onto the shelf. */
async function settleAll(folder: BookFolder): Promise<void> {
  const { files, settle, done } = await folder.findNew();
  settle(files);
  done();
}

describe("the folder for books", () => {
  it("gives what can be a book, with its place", async () => {
    const { folder } = createFolder([
      "Морето.EPUB",
      "cover.jpg",
      "notes.txt",
      "sea.m4b",
      "sea.fb2.zip",
      "sea.azw3",
      "sea.cbz",
      "sea.pdf",
    ]);
    const { files } = await folder.findNew();
    expect(namesOf(files)).toEqual([
      "Морето.EPUB",
      "sea.m4b",
      "sea.fb2.zip",
      "sea.azw3",
      "sea.cbz",
      "sea.pdf",
    ]);
    expect(files[1]?.folder).toBe("at");
    expect(files[1]?.place).toEqual({ address: "/at/sea.m4b", size: TEXT.length });
  });

  it("gives a file as new until it is done", async () => {
    const { folder, inIt } = createFolder(["a.epub"]);
    const interrupted = await folder.findNew();
    expect(namesOf(interrupted.files)).toEqual(["a.epub"]);
    const whole = await folder.findNew();
    expect(namesOf(whole.files)).toEqual(["a.epub"]);
    whole.settle(whole.files);
    expect((await folder.findNew()).files).toEqual([]);
    inIt.names = ["a.epub", "b.epub"];
    expect(namesOf((await folder.findNew()).files)).toEqual(["b.epub"]);
  });

  it("gives again what was not settled, such as the files behind a Stop", async () => {
    const { folder } = createFolder(["a.epub", "b.epub"]);
    const { files, settle, done } = await folder.findNew();
    settle(files.slice(0, 1));
    done();
    expect(namesOf((await folder.findNew()).files)).toEqual(["b.epub"]);
  });

  it("refuses a file at which the app has ended five times, and gives the others", async () => {
    const { folder } = createFolder(["bad.epub", "b.epub"]);
    for (let start = 1; start <= 5; start += 1) {
      expect(namesOf((await folder.findNew()).files)).toEqual(["bad.epub", "b.epub"]);
    }
    const { files, refused } = await folder.findNew();
    expect(namesOf(files)).toEqual(["b.epub"]);
    expect(refused).toMatchObject([{ name: "bad.epub", error: { code: "FILE_NOT_READ" } }]);
  });

  it("does not count a look after which the app went on, such as one without space for the book", async () => {
    const { folder } = createFolder(["large.m4b"]);
    for (let look = 1; look <= 7; look += 1) {
      const { files, done } = await folder.findNew();
      expect(files).toHaveLength(1);
      done();
    }
  });

  it("remembers the files of a part that does not answer for a while", async () => {
    const { folder, inIt } = createFolder(["a.epub", "card/b.epub"]);
    await settleAll(folder);
    inIt.names = ["a.epub", "c.epub"];
    await settleAll(folder);
    inIt.names = ["a.epub", "card/b.epub", "c.epub"];
    expect((await folder.findNew()).files).toEqual([]);
  });

  it("begins anew with another folder", async () => {
    const { folder } = createFolder(["a.epub"]);
    await settleAll(folder);
    expect(await folder.choose()).toBe(true);
    expect((await folder.findNew()).files).toHaveLength(1);
  });

  it("changes nothing when the window is closed without a choice", async () => {
    const { folder, nativePromise } = createFolder(["a.epub"]);
    await settleAll(folder);
    nativePromise.mockResolvedValueOnce(undefined);
    expect(await folder.choose()).toBe(false);
    expect((await folder.findNew()).files).toEqual([]);
  });

  it("has no name and no files after it was left", async () => {
    const { folder } = createFolder(["a.epub"]);
    expect(await folder.name()).toBe("Books");
    await folder.leave();
    expect(await folder.name()).toBeUndefined();
    expect((await folder.findNew()).files).toEqual([]);
  });
});

describe("a file at its place", () => {
  const place = { address: "/at/a.epub", size: TEXT.length };

  async function openOrFail() {
    const file = await openPlace(place);
    if (file === undefined) throw new Error("The file at its place did not open.");
    return file;
  }

  it("is read a part at a time, as far as it goes", async () => {
    serve(partOf);
    const file = await openOrFail();
    const read = async (from: number, to: number) =>
      new TextDecoder().decode(valueOf(await file.read(from, to)));
    expect(await read(3, 6)).toBe("the");
    expect(await read(7, 100)).toBe("woods");
    expect(await read(50, 60)).toBe("");
  });

  it.each([
    ["is gone", () => new Response("", { status: 404 })],
    ["has another size", (from: number, to: number) => partOf(from, to, 5)],
  ])("does not open when it %s", async (_, answer) => {
    serve(answer);
    expect(await openPlace(place)).toBeUndefined();
  });

  it("is read no further than asked, also when the web view goes on to the end of the file", async () => {
    serve((from) => partOf(from, TEXT.length));
    const file = await openOrFail();
    expect(new TextDecoder().decode(valueOf(await file.read(3, 6)))).toBe("the");
  });

  it.each([
    ["the whole file comes", () => new Response(TEXT, { status: 200 })],
    ["less comes than was asked for", (from: number) => partOf(from, from + 1)],
  ])("is not read when %s", async (_, answer) => {
    serve(partOf);
    const file = await openOrFail();
    serve(answer);
    expect(await file.read(3, 6)).toMatchObject({ ok: false, error: { code: "FILE_NOT_READ" } });
  });
});
