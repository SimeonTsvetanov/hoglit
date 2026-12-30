// The database of a page and its second copy: made-up ones, over which the whole storage kit runs too.
import { INTERNAL_ID } from "@app/core/contracts";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createStorage } from "./create-storage.ts";
import { createMemoryDevice } from "./memory-device.ts";
import { createPhoneCopy } from "./phone-copy.ts";
import { type CopiedCell, createCopiedDevice, type SecondCopy } from "./second-copy.ts";
import { FIRST_STEP, PLACE_COUNT } from "./test/fixtures.ts";
import { STORAGE_KIT } from "./test/kit.ts";
import { createMemoryBench } from "./test/memory-bench.ts";

const IN_STEP = `${INTERNAL_ID}:copy:in-step`;
const keyOfPlace = (id: string): string => `${INTERNAL_ID}:kitPlaceCount:${id}`;
const cellOf = (id: string, count: number): [string, string] => [
  keyOfPlace(id),
  JSON.stringify({ count, id, version: 1 }),
];

/** A phone that keeps cells, and can refuse. */
class Phone implements SecondCopy {
  cells = new Map<string, string>();
  isBroken = false;
  readAll = (): Promise<readonly CopiedCell[]> => this.#answer(() => [...this.cells]);
  write = (cells: readonly CopiedCell[]): Promise<void> =>
    this.#answer(() => {
      for (const [key, json] of cells) {
        if (json === undefined) this.cells.delete(key);
        else this.cells.set(key, json);
      }
    });
  replaceAll = (cells: readonly CopiedCell[]): Promise<void> =>
    this.#answer(() => {
      this.cells.clear();
      void this.write(cells);
    });
  #answer<Value>(act: () => Value): Promise<Value> {
    return this.isBroken ? Promise.reject(new Error("no phone")) : Promise.resolve(act());
  }
}

/** Starts the app on this phone. What is left of the last time lies in `cells`, the database, and in `words`. */
function start(
  phone: Phone,
  { cells = new Map<string, string>(), words = new Map<string, string>() } = {},
) {
  const quiet: (() => void)[] = [];
  const onBroughtBack = vi.fn<() => void>();
  const device = createCopiedDevice({
    device: { ...createMemoryDevice(cells), isEmpty: () => Promise.resolve(cells.size === 0) },
    copy: phone,
    memory: {
      getItem: (key) => words.get(key) ?? null,
      setItem: (key, word) => words.set(key, word),
      removeItem: (key) => words.delete(key),
    },
    whenQuiet: (act) => quiet.push(act),
    onBroughtBack,
  });
  const beQuiet = (): void => {
    for (const act of quiet.splice(0)) act();
  };
  return { storage: createStorage(device, FIRST_STEP), cells, words, onBroughtBack, beQuiet };
}

const warn = vi.fn<(...said: unknown[]) => void>();
const error = vi.fn<(...said: unknown[]) => void>();
beforeEach(() => {
  warn.mockReset();
  error.mockReset();
  vi.spyOn(console, "warn").mockImplementation(warn);
  vi.spyOn(console, "error").mockImplementation(error);
});

describe("a device with a second copy", () => {
  it.each(STORAGE_KIT)("$promise", ({ run }) =>
    run(
      createMemoryBench(({ cells, steps }) =>
        createStorage(
          createCopiedDevice({
            device: {
              ...createMemoryDevice(cells),
              isEmpty: () => Promise.resolve(cells.size === 0),
            },
            copy: new Phone(),
            memory: { getItem: () => null, setItem: () => undefined, removeItem: () => undefined },
            whenQuiet: () => undefined,
            onBroughtBack: () => undefined,
          }),
          steps,
        ),
      ),
    ),
  );

  it("copies each change, and takes away what is removed", async () => {
    const phone = new Phone();
    const { storage } = start(phone);
    await storage.change(PLACE_COUNT, "a", () => ({ count: 1 }));
    await storage.change(PLACE_COUNT, "b", () => ({ count: 2 }));
    await vi.waitFor(() => {
      expect([...phone.cells]).toEqual([cellOf("a", 1), cellOf("b", 2)]);
    });
    await storage.remove(PLACE_COUNT, "a");
    await vi.waitFor(() => {
      expect([...phone.cells]).toEqual([cellOf("b", 2)]);
    });
  });

  it("brings everything back when the database is empty, and says so", async () => {
    const phone = new Phone();
    phone.cells = new Map([cellOf("a", 7)]);
    const { storage, cells, onBroughtBack } = start(phone);
    expect(await storage.read(PLACE_COUNT, "a")).toMatchObject({ ok: true, value: { count: 7 } });
    expect(cells.size).toBe(1);
    expect(onBroughtBack).toHaveBeenCalledOnce();
  });

  it("never writes over a database that holds something", async () => {
    const phone = new Phone();
    phone.cells = new Map([cellOf("a", 7), cellOf("b", 7)]);
    const { storage, onBroughtBack } = start(phone, { cells: new Map([cellOf("a", 8)]) });
    expect(await storage.read(PLACE_COUNT, "a")).toMatchObject({ value: { count: 8 } });
    expect(await storage.read(PLACE_COUNT, "b")).toEqual({ ok: true, value: undefined });
    expect(onBroughtBack).not.toHaveBeenCalled();
  });

  it("copies all that a reader has from before there was a copy, once", async () => {
    const phone = new Phone();
    const app = start(phone, { cells: new Map([cellOf("a", 1), cellOf("b", 2)]) });
    await app.storage.read(PLACE_COUNT, "a");
    expect(phone.cells.size).toBe(0);
    app.beQuiet();
    await vi.waitFor(() => {
      expect(app.words.has(IN_STEP)).toBe(true);
    });
    expect([...phone.cells]).toEqual([cellOf("a", 1), cellOf("b", 2)]);

    const replaceAll = vi.spyOn(phone, "replaceAll");
    const tomorrow = start(phone, app);
    await tomorrow.storage.read(PLACE_COUNT, "a");
    tomorrow.beQuiet();
    expect(replaceAll).not.toHaveBeenCalled();
  });

  it("keeps the change when the phone refuses, and catches up at the next start", async () => {
    const phone = new Phone();
    const app = start(phone, { words: new Map([[IN_STEP, "yes"]]) });
    phone.isBroken = true;
    expect(await app.storage.change(PLACE_COUNT, "a", () => ({ count: 1 }))).toMatchObject({
      ok: true,
    });
    await vi.waitFor(() => {
      expect(warn).toHaveBeenCalledOnce();
    });
    expect(app.words.has(IN_STEP)).toBe(false);

    phone.isBroken = false;
    const tomorrow = start(phone, app);
    await tomorrow.storage.read(PLACE_COUNT, "a");
    tomorrow.beQuiet();
    await vi.waitFor(() => {
      expect([...phone.cells]).toEqual([cellOf("a", 1)]);
    });
  });

  it("begins as for a new reader when the copy cannot be read", async () => {
    const phone = new Phone();
    phone.isBroken = true;
    const { storage } = start(phone);
    expect(await storage.read(PLACE_COUNT, "a")).toEqual({ ok: true, value: undefined });
    expect(error).toHaveBeenCalledOnce();
  });
});

it("the copy of the phone asks Kotlin by these names", async () => {
  const nativePromise =
    vi.fn<(plugin: string, method: string, options: object) => Promise<unknown>>();
  nativePromise.mockResolvedValue({ cells: [["k", "{}"]] });
  const copy = createPhoneCopy({ nativePromise });
  expect(await copy.readAll()).toEqual([["k", "{}"]]);
  await copy.write([["k"]]);
  await copy.replaceAll([]);
  expect(nativePromise.mock.calls).toEqual([
    ["Copy", "readAll", {}],
    ["Copy", "write", { cells: [["k"]] }],
    ["Copy", "replaceAll", { cells: [] }],
  ]);
});
