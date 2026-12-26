// Every way in which one file can be refused (docs/SPEC.md, "The edges of every flow"): the reader hears which it was, and
// the shelf is exactly as before.
import type { Failure, PlainErrorCode } from "@app/core/contracts";
import type { GivenFile } from "@app/platform/files";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { importBooks } from "./index.ts";
import { type Device, failAt, startOn } from "./test/made-up-app.ts";
import { giveTale, giveText } from "./test/made-up-tales.ts";
import { createQuietDevice, SEA } from "./test/the-sea.ts";

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
});

const LAND = giveTale("land.tale", { title: "The land" });

/** A device with one book on the shelf, whose place somebody has kept. */
async function createFullShelf(): Promise<Device> {
  const device = createQuietDevice();
  await importBooks(startOn(device).context, [LAND]);
  device.cells.set("a place", "of another module");
  return device;
}

/** Everything that a device holds, as it lies there. */
const allOn = ({ cells, disk }: Device) => ({ cells: new Map(cells), files: [...disk.files] });

/** A book that its engine refuses. */
const refusedAs = (refusal: PlainErrorCode): GivenFile => giveTale("sea.tale", { refusal });

const LOST: GivenFile = {
  ...SEA,
  read: () => Promise.resolve({ ok: false, error: { code: "FILE_NOT_READ" } }),
};

describe("a file that is refused", () => {
  it.each<[string, GivenFile, Failure]>([
    ["that is damaged (E-01)", refusedAs("READER_FILE_DAMAGED"), { code: "READER_FILE_DAMAGED" }],
    ["that nobody knows (E-02)", giveText("a.txt", "Dear reader"), { code: "FORMAT_UNKNOWN" }],
    [
      "that a later wave will open (E-02)",
      giveText("sea.epub", "{\\rtf1\\ansi"),
      { code: "FORMAT_LATER", values: { format: "RTF" } },
    ],
    [
      "that the app will never open (E-02)",
      giveText("sea.epub", "AT&TFORM"),
      { code: "FORMAT_NOT_TAKEN", values: { format: "DjVu" } },
    ],
    [
      "that a shop has locked (E-03)",
      refusedAs("READER_FILE_LOCKED"),
      { code: "READER_FILE_LOCKED" },
    ],
    [
      "that is too large (E-04)",
      refusedAs("READER_FILE_TOO_LARGE"),
      { code: "READER_FILE_TOO_LARGE" },
    ],
    ["that is empty", giveText("sea.epub", ""), { code: "FILE_EMPTY" }],
    ["that has gone meanwhile", LOST, { code: "FILE_NOT_READ" }],
  ])("%s is told by its own code, and nothing of it is ever written", async (_, file, error) => {
    const device = await createFullShelf();
    const before = allOn(device);
    const { context, calls } = startOn(device);
    expect(await importBooks(context, [file])).toEqual([
      { name: file.name, outcome: "refused", error },
    ]);
    expect(calls).toEqual(["change arrival", "change arrival", "remove arrival"]);
    expect(allOn(device)).toEqual(before);
  });

  it("whose engine is switched off is not lost, and says so", async () => {
    const { context, registry } = startOn(await createFullShelf());
    await registry.setPersonal("engine.tale", false);
    expect(await importBooks(context, [SEA])).toMatchObject([
      { outcome: "refused", error: { code: "FORMAT_OFF" } },
    ]);
  });

  it("does not hold up the next one", async () => {
    const { context } = startOn(await createFullShelf());
    expect(await importBooks(context, [refusedAs("READER_FILE_DAMAGED"), SEA])).toMatchObject([
      { outcome: "refused" },
      { outcome: "added" },
    ]);
  });
});

describe("a device that refuses", () => {
  it("because it is full, is told with the space that the file needs and that the app uses (E-05)", async () => {
    const device = await createFullShelf();
    const before = allOn(device);
    const { context } = startOn(device, failAt(1));
    const values = { needed: SEA.size, used: LAND.size };
    expect(await importBooks(context, [SEA])).toEqual([
      { name: "sea.tale", outcome: "refused", error: { code: "NO_SPACE_FOR_BOOK", values } },
    ]);
    expect(allOn(device)).toEqual(before);
  });

  it("because it is full, says so without numbers when it cannot count either", async () => {
    const device = await createFullShelf();
    const { context } = startOn(device, failAt(1));
    vi.spyOn(device.disk.files, "keys").mockImplementation(() => {
      throw new Error("made up: the folder cannot be read");
    });
    const onSettled = vi.fn();
    expect(await importBooks(context, [SEA], { onSettled })).toMatchObject([
      { error: { code: "STORAGE_FULL" } },
    ]);
    expect(onSettled, "with more space it may come in").not.toHaveBeenCalled();
  });

  it.each([0, 1, 2])("because it stores nothing, from step %i on, says that", async (step) => {
    const device = await createFullShelf();
    const before = allOn(device);
    const { context } = startOn(device, failAt(step, "STORAGE_BLOCKED"));
    expect(await importBooks(context, [SEA])).toMatchObject([
      { outcome: "refused", error: { code: "STORAGE_BLOCKED" } },
    ]);
    expect(allOn(device)).toEqual(before);
  });
});

describe("the same file again", () => {
  it("leads to its book, whatever it is called now, and changes nothing on the device, not even its place (E-07)", async () => {
    const device = await createFullShelf();
    const before = allOn(device);
    const [first] = await importBooks(startOn(device).context, [LAND]);
    const again = { ...LAND, name: "land (1).tale" };
    const { context } = startOn(device);
    expect(await importBooks(context, [again])).toEqual([
      { ...first, name: "land (1).tale", outcome: "alreadyThere" },
    ]);
    expect(allOn(device)).toEqual(before);
  });
});
