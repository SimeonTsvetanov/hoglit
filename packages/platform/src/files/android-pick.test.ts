// The books that a reader picks in the Android app, on a bridge that is made up. A real phone is asked in tests/e2e/android.
import { afterEach, describe, expect, it, vi } from "vitest";
import { createAndroidPick } from "./android-pick.ts";
import type { GivenFile } from "./port.ts";

const TEXT = "In the woods";

/** The page of the app, which answers with the file, or with the part that was asked for. */
function stubPhone(): ReturnType<
  typeof vi.fn<(address: string, init?: RequestInit) => Promise<Response>>
> {
  const answer = vi.fn<(address: string, init?: RequestInit) => Promise<Response>>(
    (address, init) => {
      if (address === "/gone") return Promise.resolve(new Response("", { status: 404 }));
      // because the test only ever sends a plain object
      const range = (init?.headers as Record<string, string> | undefined)?.["range"];
      const [from = 0, to = TEXT.length - 1] = range?.match(/\d+/g)?.map(Number) ?? [];
      return Promise.resolve(
        range === undefined
          ? new Response(TEXT)
          : new Response(TEXT.slice(from, to + 1), { status: 206 }),
      );
    },
  );
  vi.stubGlobal("fetch", answer);
  return answer;
}

/** Picks these files as Kotlin tells of them. */
function pick(
  files: readonly object[],
  options = { several: true, stay: true },
): Promise<readonly GivenFile[]> {
  const pickInPage = vi.fn(() =>
    Promise.resolve([{ name: "from-the-page", size: 0, read: vi.fn() }]),
  );
  return createAndroidPick(
    { nativePromise: () => Promise.resolve({ files }) },
    pickInPage,
  )(options);
}

const textOf = async (
  file: GivenFile | undefined,
  from = 0,
  to = TEXT.length,
): Promise<unknown> => {
  const read = await file?.read(from, to);
  return read?.ok === true ? new TextDecoder().decode(read.value) : read?.error.code;
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("a book picked in the Android app", () => {
  it("stays where it lies when the phone lets us read it for good", async () => {
    stubPhone();
    const [file] = await pick([{ name: "a.epub", address: "/a", size: TEXT.length, stays: true }]);
    expect(file).toMatchObject({ name: "a.epub", place: { address: "/a", size: TEXT.length } });
    expect(await textOf(file, 3, 6)).toBe("the");
  });

  it("has no place when it is only lent, and is fetched one time, with the first question", async () => {
    const phone = stubPhone();
    const [file] = await pick([{ name: "b.epub", address: "/b", size: TEXT.length, stays: false }]);
    expect(file).toMatchObject({ name: "b.epub", size: TEXT.length });
    expect(file).not.toHaveProperty("place");
    expect(phone).not.toHaveBeenCalled();
    expect(await textOf(file, 0, 2)).toBe("In");
    expect(await textOf(file, 3, 6)).toBe("the");
    expect(phone).toHaveBeenCalledOnce();
  });

  it("is not read when other bytes come than the phone has told of", async () => {
    stubPhone();
    const [file] = await pick([{ name: "c.epub", address: "/c", size: 5, stays: false }]);
    expect(await textOf(file, 0, 5)).toBe("FILE_NOT_READ");
  });

  it("is read at once when the phone does not tell its size, and left out when it cannot be read", async () => {
    stubPhone();
    const files = await pick([
      { name: "d.epub", address: "/d", size: 0, stays: false },
      { name: "e.epub", address: "/gone", size: 0, stays: false },
    ]);
    expect(files.map(({ name, size }) => ({ name, size }))).toEqual([
      { name: "d.epub", size: TEXT.length },
    ]);
    expect(await textOf(files[0])).toBe(TEXT);
  });

  it("is none when the window was closed", async () => {
    expect(await pick([])).toEqual([]);
  });
});

describe("what is no book", () => {
  it("is picked in the window of the page", async () => {
    const files = await pick([], { several: false, stay: false });
    expect(files.map(({ name }) => name)).toEqual(["from-the-page"]);
  });
});
