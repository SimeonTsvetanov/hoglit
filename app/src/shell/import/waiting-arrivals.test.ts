// A start that cannot finish now what an interrupted import has left: nothing of it is lost, the reader hears why, and the
// next start tries again. What a start finishes, removes and names: left-arrivals.test.ts.
import type { Failure, PlainErrorCode } from "@app/core/contracts";
import { storagePort, storedFilesPort } from "@app/platform/storage";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { importBooks } from "./index.ts";
import { endDuring, notArrived, startAgain } from "./test/ended-app.ts";
import {
  type Device,
  endAppsOn,
  failAt,
  type MadeUpApp,
  startOn,
  type Watch,
} from "./test/made-up-app.ts";
import { giveTale } from "./test/made-up-tales.ts";
import { SEA } from "./test/the-sea.ts";

const LAND = giveTale("land.tale", { title: "The land" });
const BLOCKED = { ok: false, error: { code: "STORAGE_BLOCKED" } } as const;

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
});

/** Answers one call with a failure: the first with this name, or a later one when some may pass before it. */
function refuse(name: string, passing = 0, code: PlainErrorCode = "STORAGE_BLOCKED"): Watch {
  let before = 0;
  return (call, run) => {
    if (call !== name || before++ !== passing) return run();
    // because every call of both ports that can fail answers with a `Result`
    return Promise.resolve({ ok: false, error: { code } }) as never;
  };
}

/** Proves that everything the next start needs is still there: that one finishes the book and has nothing to tell. */
async function expectFinishedNextTime(device: Device): Promise<void> {
  const { told, look } = await startAgain(endAppsOn(device));
  expect(told).toEqual([]);
  expect(await look()).toMatchObject({ books: [{ title: "The sea" }], arrivals: [] });
}

describe("a book that cannot be finished now", () => {
  it.each<[string, PlainErrorCode, (app: MadeUpApp) => unknown]>([
    [
      "its engine is off",
      "FORMAT_OFF",
      ({ registry }) => registry.setPersonal("engine.tale", false),
    ],
    [
      "its engine does not load",
      "ENGINE_NOT_LOADED",
      ({ context }) =>
        vi
          .spyOn(context, "openerOf")
          .mockResolvedValue({ ok: false, error: { code: "ENGINE_NOT_LOADED" } }),
    ],
  ])("because %s, stays on its way, and the reader hears why", async (_, code, prepare) => {
    const device = await endDuring(2);
    const { told, look } = await startAgain(device, { prepare });
    expect(told).toEqual([expect.objectContaining({ code })]);
    expect(await look()).toMatchObject({ books: [], arrivals: [{ name: "sea.tale" }] });
    await expectFinishedNextTime(device);
  });

  it.each<PlainErrorCode>(["STORAGE_FULL", "STORAGE_BLOCKED"])(
    "because the device answers %s, stays on its way, and the reader hears why",
    async (code) => {
      const device = await endDuring(2);
      // The first call of the start notes the fingerprint, the second keeps the cover, the third writes the edition.
      const { told, look } = await startAgain(device, { watch: failAt(2, code) });
      expect(told).toEqual([{ code }]);
      expect(await look()).toMatchObject({ books: [], editions: [], arrivals: [{}] });
      await expectFinishedNextTime(device);
    },
  );

  it.each<[string, Parameters<typeof startAgain>[1]]>([
    [
      "the files",
      {
        prepare: ({ context }) =>
          vi.spyOn(context.bodyOf(storedFilesPort), "list").mockResolvedValueOnce(BLOCKED),
      },
    ],
    ["the records of files", { watch: refuse("list file") }],
    ["the editions", { watch: refuse("list edition") }],
    // The first time they are listed to see whether there is anything to do.
    ["the arrivals once more", { watch: refuse("list arrival", 1) }],
  ])("because nobody can list %s, is not taken for lost", async (_, options) => {
    const device = await endDuring(4, { files: [SEA, LAND, LAND] });
    const { told, look } = await startAgain(device, options);
    expect(told).toEqual([BLOCKED.error]);
    expect(await look()).toMatchObject({ arrivals: [{}, {}, {}], bytes: [expect.any(String)] });
    const next = await startAgain(endAppsOn(device));
    expect(next.told).toEqual([notArrived("land.tale", "land.tale")]);
    expect(await next.look()).toMatchObject({ books: [{ title: "The sea" }] });
  });

  it("because a failure could not be taken back, keeps its bytes whatever the failure was", async () => {
    const device = await endDuring(4);
    const refuseFile = refuse("change file", 0, "RECORD_DAMAGED");
    const refuseBook = refuse("remove book");
    const { told, look } = await startAgain(device, {
      watch: (call, run) => refuseFile(call, () => refuseBook(call, run)),
    });
    expect(told).toEqual([{ code: "RECORD_DAMAGED" }]);
    const { arrivals, bytes } = await look();
    expect([arrivals.length, bytes.length]).toEqual([1, 2]);
    await expectFinishedNextTime(device);
  });

  it("because of a mistake of ours, does not keep the others from being named", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const mistake = new Error("made up");
    // Two arrivals, then the bytes of the first file.
    const device = await endDuring(3, { files: [SEA, LAND] });
    const { told, look } = await startAgain(device, {
      watch: (call, run) => (call === "change edition" ? Promise.reject(mistake) : run()),
    });
    expect(consoleError).toHaveBeenCalledExactlyOnceWith(expect.any(String), mistake);
    consoleError.mockRestore();
    expect(told).toEqual([notArrived("land.tale")]);
    expect((await look()).arrivals).toMatchObject([{ name: "sea.tale" }]);
    await expectFinishedNextTime(device);
  });
});

describe("a book whose fingerprint was not noted before the app ended", () => {
  /** Ends an app after the bytes of its file were kept and before their fingerprint was noted. */
  const endBeforeNote = () => endDuring(2);

  it("is not called lost when the reader has added its file again meanwhile", async () => {
    const device = await endBeforeNote();
    await startAgain(device, {
      prepare: ({ registry }) => registry.setPersonal("engine.tale", false),
    });
    const later = endAppsOn(device);
    expect(await importBooks(startOn(later).context, [SEA])).toMatchObject([{ outcome: "added" }]);
    await expectFinishedNextTime(later);
  });

  it("is not called lost when its arrival could not be removed the first time", async () => {
    const device = await endBeforeNote();
    const { told, look } = await startAgain(device, { watch: refuse("remove arrival") });
    expect(told).toEqual([]);
    expect(await look()).toMatchObject({ books: [{ title: "The sea" }], arrivals: [{}] });
    await expectFinishedNextTime(device);
  });

  it("is finished also when the fingerprint cannot be noted now either", async () => {
    const { told, look } = await startAgain(await endBeforeNote(), {
      watch: refuse("change arrival"),
    });
    expect(told).toEqual([]);
    expect(await look()).toMatchObject({ books: [{ title: "The sea" }], arrivals: [] });
  });
});

describe("a book without its file that cannot be taken off the shelf now", () => {
  it.each([
    ["change book", 0],
    // The first time each is listed to see which bytes have no name.
    ["list edition", 1],
    ["list file", 1],
  ])("because of a refused %s, is taken off it at the next start", async (call, passing) => {
    const device = await endDuring(6);
    device.disk.files.clear();
    const { told, look } = await startAgain(device, { watch: refuse(call, passing) });
    expect(told).toEqual([BLOCKED.error]);
    expect(await look()).toMatchObject({ books: [{ isOnShelf: true }], arrivals: [{}] });
    const next = await startAgain(endAppsOn(device));
    expect(next.told).toEqual([notArrived("sea.tale")]);
    expect(await next.look()).toMatchObject({ books: [{ isOnShelf: false }], arrivals: [] });
  });
});

describe("a start that cannot clear up", () => {
  it.each(["claim", "list"] as const)(
    "because the storage refuses its %s, says so",
    async (call) => {
      const { told } = await startAgain(await endDuring(4), {
        prepare: ({ context }) =>
          vi.spyOn(context.bodyOf(storagePort), call).mockResolvedValue(BLOCKED),
      });
      expect(told).toEqual<Failure[]>([BLOCKED.error]);
    },
  );

  it("because of a mistake of ours, does not reject, and lets others import", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const mistake = new Error("made up");
    const { context } = await startAgain(await endDuring(4), {
      prepare: (app) =>
        vi.spyOn(app.context.bodyOf(storagePort), "list").mockRejectedValueOnce(mistake),
    });
    expect(consoleError).toHaveBeenCalledExactlyOnceWith(expect.any(String), mistake);
    expect(await importBooks(context, [LAND])).toMatchObject([{ outcome: "added" }]);
    consoleError.mockRestore();
  });
});
