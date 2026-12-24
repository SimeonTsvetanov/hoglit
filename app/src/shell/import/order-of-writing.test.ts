// The order in which an import writes, and what it is for: whatever fails and whenever the app ends, the shelf stays whole or
// the next start can make it so.
import { INTERNAL_ID } from "@app/core/contracts";
import { BOOK, EDITION, FILE } from "@app/core/library";
import { storagePort } from "@app/platform/storage";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ARRIVAL, importBooks } from "./index.ts";
import { type Held, startOn, type Watch } from "./test/made-up-app.ts";
import { fingerprintOf, giveTale } from "./test/made-up-tales.ts";
import { COVER, createQuietDevice, known, SEA, takeOffShelf } from "./test/the-sea.ts";

/** Every call that writes, for a new book with a cover. */
const ORDER = [
  "change arrival",
  "keep",
  "change arrival",
  "keep",
  "change edition",
  "change book",
  "change file",
  "send book.added",
  "remove arrival",
];

/** What a full disk answers. Every call of both ports that can fail answers with a `Result`, so it fits each of them. */
const FULL = Promise.resolve({ ok: false, error: { code: "STORAGE_FULL" } }) as never;

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
});

/** Fails one step of {@link ORDER} as a full disk does, found by its name and by how often that came before. */
function failAt(step: number): Watch {
  const seen: string[] = [];
  const timesBefore = ORDER.slice(0, step).filter((call) => call === ORDER[step]).length;
  return (call, run) => {
    const isFailing =
      call === ORDER[step] && seen.filter((one) => one === call).length === timesBefore;
    seen.push(call);
    return isFailing ? FULL : run();
  };
}

/** Fails every call with one of these names. With " again" behind the name, the first one passes. */
function failCalls(...failing: readonly string[]): Watch {
  const seen = new Set<string>();
  return (call, run) => {
    const names = seen.has(call) ? [call, `${call} again`] : [call];
    seen.add(call);
    return names.some((name) => failing.includes(name)) ? FULL : run();
  };
}

/** Lets this many calls pass and answers none after them, as if the app had ended there. */
function endAfter(passing: number): Watch {
  let count = 0;
  return (_call, run) => {
    count += 1;
    return count <= passing ? run() : new Promise(() => undefined);
  };
}

describe("a new book", () => {
  it("is said to be added once, and only after everything is kept", async () => {
    const { context, calls } = startOn(createQuietDevice());
    await importBooks(context, [SEA]);
    expect(calls).toEqual(ORDER);
  });
});

describe("a write that fails", () => {
  // Every write but the last, which only tidies up.
  const failing = ORDER.slice(0, -1).flatMap((call, index) =>
    call.startsWith("send") ? [] : [[index, call] as const],
  );

  it.each(failing)("at step %i, %s, leaves an empty shelf empty", async (index) => {
    const device = createQuietDevice();
    const { context } = startOn(device, failAt(index));
    expect(await importBooks(context, [SEA])).toEqual([
      { name: "sea.tale", outcome: "refused", error: { code: "STORAGE_FULL" } },
    ]);
    expect(device.cells).toEqual(new Map());
    expect([...device.disk.files.keys()]).toEqual([]);
  });

  // A book that stands on the shelf has its cover, so nothing fails there at the step that would keep it.
  it.each(failing)("at step %i, %s, leaves a full shelf as it was", async (index) => {
    const device = createQuietDevice();
    // Another book with the same cover, and the same book, once on the shelf and once off it.
    const land = giveTale("land.tale", { title: "The land", cover: COVER });
    const before = startOn(device);
    await importBooks(before.context, [land, SEA]);
    const id = await fingerprintOf(SEA);
    for (const isOff of [false, true]) {
      if (isOff) await takeOffShelf(before, id);
      const held = await before.look();
      await importBooks(startOn(device, failAt(index)).context, [SEA]);
      expect(await before.look()).toEqual(held);
    }
  });

  it("does not take back what somebody else has changed meanwhile", async () => {
    const device = createQuietDevice();
    const app = startOn(device);
    const id = await fingerprintOf(SEA);
    await importBooks(app.context, [SEA]);
    await takeOffShelf(app, id);
    const outline = { countingRule: 1, chapters: [{ characters: 5, words: 1 }], contents: [] };
    const cover = { fingerprint: "drawn", mediaType: "image/png" };
    const correctAndFail: Watch = async (call, run) => {
      if (call !== "change file") return run();
      const storage = app.context.bodyOf(storagePort);
      await storage.change(BOOK, id, (now) => ({ ...known(now), title: "Mare" }));
      await storage.change(EDITION, id, (now) => ({ ...known(now), outline, cover }));
      return FULL;
    };
    await importBooks(startOn(device, correctAndFail).context, [SEA]);
    const { books, editions } = await app.look();
    expect(books).toMatchObject([{ title: "Mare", isOnShelf: false }]);
    expect(editions).toMatchObject([{ outline, cover }]);
  });

  it.each([FILE, EDITION, ARRIVAL])(
    "keeps the bytes when a record of the kind $name cannot be read, because it may name them",
    async ({ name }) => {
      const device = createQuietDevice();
      device.cells.set(`${INTERNAL_ID}:${name}:damaged`, "{}");
      await importBooks(startOn(device, failCalls("change file")).context, [SEA]);
      expect(device.disk.files.size).toBe(2);
    },
  );

  it.each([FILE, EDITION, ARRIVAL])(
    "keeps the bytes when the records of the kind $name cannot be listed",
    async ({ name }) => {
      const device = createQuietDevice();
      await importBooks(startOn(device, failCalls("change file", `list ${name}`)).context, [SEA]);
      expect(device.disk.files.size).toBe(2);
    },
  );
});

/** Finds what the next start could neither finish nor remove (docs/adr/001-what-a-reader-keeps.md, `arrival`). */
function findLooseEnds({ books, editions, files, arrivals, bytes }: Held): readonly string[] {
  const onTheirWay = arrivals.map(({ editionId }) => editionId).filter((id) => id !== undefined);
  const covers = editions.flatMap(({ cover }) => cover?.fingerprint ?? []);
  const named = [...onTheirWay, ...covers, ...files.map(({ id }) => id)];
  const isNamed = (id: string) => files.some((file) => file.id === id) || onTheirWay.includes(id);
  return [
    ...named.filter((id) => !bytes.includes(id)).map((id) => `The bytes of ${id} are missing.`),
    ...books
      .filter(({ id }) => !isNamed(id))
      .map(({ title }) => `Nobody says if ${title} is whole.`),
    ...files
      .filter(({ id }) => !editions.some((edition) => edition.id === id))
      .map(({ id }) => `The file ${id} is of no edition.`),
    ...files
      .filter(({ id }) => !books.some((book) => book.id === id))
      .map(({ id }) => `The file ${id} is of no book.`),
    ...books
      .filter(({ id }) => !editions.some(({ bookId }) => bookId === id))
      .map(({ title }) => `The book ${title} has no edition.`),
  ];
}

describe("a failure that cannot be taken back", () => {
  it.each([
    ["the book of an empty shelf", false, ["change file", "remove book"]],
    ["the edition of an empty shelf", false, ["change file", "remove edition"]],
    ["the book that was off the shelf", true, ["change file", "change book again"]],
    ["the edition of a book that was off the shelf", true, ["change file", "change edition again"]],
  ])("because %s stays, leaves the next start all it needs", async (_what, isOff, failing) => {
    const device = createQuietDevice();
    const id = await fingerprintOf(SEA);
    if (isOff) {
      const before = startOn(device);
      await importBooks(before.context, [SEA]);
      await takeOffShelf(before, id);
    }
    const refusal = [{ outcome: "refused", error: { code: "STORAGE_FULL" } }];
    const { context, look } = startOn(device, failCalls(...failing));
    expect(await importBooks(context, [SEA])).toMatchObject(refusal);
    const held = await look();
    expect(held).toMatchObject({ editions: [{ id }], files: [], arrivals: [{ editionId: id }] });
    expect(findLooseEnds(held)).toEqual([]);
    // Another try that fails takes nothing of that away.
    await importBooks(startOn(device, failCalls("change file")).context, [SEA]);
    expect(await look()).toEqual(held);
  });

  it("lets the next try add the book, and those who hear `book.added` learn of it", async () => {
    const device = createQuietDevice();
    await importBooks(startOn(device, failCalls("change file", "remove book")).context, [SEA]);
    const { context, calls } = startOn(device);
    expect(await importBooks(context, [SEA])).toMatchObject([{ outcome: "added" }]);
    expect(calls).toContain("send book.added");
  });
});

describe("an app that ends in the middle", () => {
  const writes = ORDER.filter((call) => !call.startsWith("send"));

  it.each(writes.map((call, index) => [index, call] as const).slice(1))(
    "before step %i, %s, leaves nothing that the next start cannot tell",
    async (passing) => {
      const { context, look, calls } = startOn(createQuietDevice(), endAfter(passing));
      void importBooks(context, [SEA]);
      await vi.waitFor(() => {
        expect(calls.filter((call) => !call.startsWith("send"))).toHaveLength(passing + 1);
      });
      const held = await look();
      expect(held.arrivals).toMatchObject([{ name: "sea.tale" }]);
      expect(findLooseEnds(held)).toEqual([]);
    },
  );
});
