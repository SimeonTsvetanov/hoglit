// The backup over the whole app: everything that it has ever stored goes into one file and comes back out of it (AC-38). Whoever
// adds a kind of record is asked here whether it goes along; the rules are in docs/adr/001-what-a-reader-keeps.md, "What a
// backup takes along".
import { globSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { EARLIER_GROWTH, growthOf, NO_GROWTH } from "@app/core/companion";
import type { BookFile, ModuleContext } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { BOOK, EDITION, FILE } from "@app/core/library";
import { NOTE } from "@app/core/notes";
import { REWARD } from "@app/core/rewards";
import { SESSION } from "@app/core/sessions";
import { storagePort, storedFilesPort } from "@app/platform/storage";
import { createMemoryDisk } from "@app/platform/storage/memory-files";
import { makePage } from "@app/samples";
import { describe, expect, it, vi } from "vitest";
import { loadBuiltModules } from "../../scripts/generate/built-modules.ts";
import { CONFIG_FILE, parseConfig } from "../../scripts/structure/config.ts";
import { loadBothWays } from "../src/features/backup/index.ts";
import { deleteHistory, startRecorder } from "../src/shell/recorder/index.ts";
import { readSavedCopies } from "./saved-copies.ts";
import { startInMemory } from "./start-in-memory.ts";

const { CARRIED_KINDS, findFiles, openGiven, packFiles, restore } = await loadBothWays();

const ROOT = fileURLToPath(new URL("../..", import.meta.url));

/** The kinds that stay on their device, and why. */
const LEFT_BEHIND: Readonly<Record<string, string>> = {
  openSession: "a session that is going on; it is counted on its own device",
  arrival: "a file on its way to the shelf of this device",
  bookListChoice: "a consent holds for the profile in which it was given",
  signedIn: "the key to the profile of the reader",
  persistenceRequest: "what this browser has answered",
  unshownBook: "what this browser could not show",
};

/** What the saved copies need as a file, by the name that it has there. */
const FILE_NAME = /\b[\da-f]{64}\b/g;
/** The one among them that is a cover: a backup brings only what the shelf can show. */
const COVER_NAME = /"cover":\{"fingerprint":"([\da-f]{64})"/;

/** The rewards that the sessions of the saved copies earn. */
const EARNED = ["christmas", "day-1"];

interface Device {
  readonly context: ModuleContext;
}

/** Starts the whole app on a device of its own. */
async function startOn(cells = new Map<string, string>()): Promise<Device> {
  const { registry } = await startInMemory({ cells, disk: createMemoryDisk() });
  await startRecorder(registry.contextOf("shell.recorder"), {
    appVersion: "1.2.3",
    tellReader: () => undefined,
  });
  return { context: registry.contextOf("feature.backup") };
}

/**
 * A device that holds all saved copies of all steps, and a real file behind every name. The names of the copies are made up, so
 * each is replaced by the one that its file really gets, in all records.
 */
async function startUsed(): Promise<Device> {
  // A later step may have a newer copy of the same record: the last one wins, as on a device.
  const copies = new Map(readSavedCopies(ROOT).flatMap(({ cells }) => [...cells]));
  const names = new Set([...copies].flat().flatMap((text) => text.match(FILE_NAME) ?? []));
  const covers = [...copies.values()].flatMap((text) => COVER_NAME.exec(text)?.[1] ?? []);
  const fileFor = (name: string): BookFile =>
    covers.includes(name)
      ? fileOf(makePage({ width: 20 + covers.indexOf(name), height: 30, colours: [[9, 9, 9]] }))
      : memoryFile(`The file ${name}`);
  const { context } = await startOn();
  const real = new Map<string, string>();
  for (const name of names) {
    const kept = await context.bodyOf(storedFilesPort).keep(fileFor(name));
    real.set(name, valueOf(kept).fingerprint);
  }
  const rename = (text: string): string =>
    text.replace(FILE_NAME, (name) => real.get(name) ?? name);
  const cells = new Map([...copies].map(([key, text]) => [rename(key), rename(text)]));
  const used = await startOn(cells);
  for (const name of names) {
    await used.context.bodyOf(storedFilesPort).keep(fileFor(name));
  }
  // Such as the one for reading at Christmas: the app looks at its start what the sessions have earned.
  await vi.waitFor(async () => {
    const { records } = valueOf(await used.context.bodyOf(storagePort).list(REWARD));
    expect(records.map(({ id }) => id)).toEqual(expect.arrayContaining(EARNED));
  });
  return used;
}

const memoryFile = (text: string): BookFile => fileOf(new TextEncoder().encode(text));

function fileOf(bytes: Uint8Array<ArrayBuffer>): BookFile {
  return {
    size: bytes.byteLength,
    read: (from, to) => Promise.resolve({ ok: true, value: bytes.slice(from, to) }),
  };
}

/** Saves a backup of a device, as the sheet does it. */
async function save({ context }: Device, contents: "small" | "all"): Promise<BookFile> {
  const { small, large } = valueOf(await findFiles(context));
  const names = contents === "all" ? [...small, ...large.names] : small;
  const followed = { signal: new AbortController().signal, onProgress: () => undefined };
  const packed = valueOf(await packFiles(context, names, followed));
  if (packed === undefined) throw new Error("Nobody stopped it, and yet there is no backup.");
  return packed;
}

/** Restores a backup on a device, and returns how many records were damaged. */
async function bringBack({ context }: Device, backup: BookFile): Promise<number> {
  const given = valueOf(await openGiven(backup));
  return valueOf(await restore(context, given, () => undefined)).damaged;
}

/** All that a device has of the kinds that a backup carries, as the app reads it. */
async function contentOf({ context }: Device): Promise<Readonly<Record<string, unknown>>> {
  const storage = context.bodyOf(storagePort);
  const lists = await Promise.all(
    CARRIED_KINDS.map(async ({ kind }) => {
      const { records, unread } = valueOf(await storage.list(kind));
      expect(unread, `Unread records of ${kind.name}`).toEqual([]);
      // A sum that names no session is the same as one from before they were named.
      const whole = records.map((one) => (kind === EARLIER_GROWTH ? { counted: [], ...one } : one));
      return [kind.name, whole.toSorted((a, b) => (a.id < b.id ? -1 : 1))] as const;
    }),
  );
  return Object.fromEntries(lists);
}

/** What the hedgehog has grown by. */
async function growthOn({ context }: Device): Promise<{ tenths: number; days: number }> {
  const storage = context.bodyOf(storagePort);
  const [earlier = NO_GROWTH] = valueOf(await storage.list(EARLIER_GROWTH)).records;
  const { tenths, days } = growthOf(valueOf(await storage.list(SESSION)).records, earlier);
  return { tenths, days };
}

async function removeHistory({ context }: Device): Promise<void> {
  expect(await deleteHistory(context.contextOf("shell.recorder"))).toMatchObject({ ok: true });
}

describe("the kinds of records", () => {
  const paths = globSync("{app,edge,packages/*}/src/**/*.ts", { cwd: ROOT });
  const { layers } = parseConfig(readFileSync(`${ROOT}/${CONFIG_FILE}`, "utf8"));

  it("each go into a backup, or are left behind for a reason", async () => {
    const modules = await loadBuiltModules({ root: ROOT, paths, layers });
    const all = modules.flatMap(({ kinds }) => kinds.map(({ kind }) => kind.name));
    const carried = CARRIED_KINDS.map(({ kind }) => kind.name);
    expect(
      all.filter((name) => !carried.includes(name) && !Object.hasOwn(LEFT_BEHIND, name)),
      "Would a reader miss the new kind on a new phone? Then give it a line with its rule in " +
        "app/src/features/backup/carried-kinds.ts, else one with the reason in LEFT_BEHIND. A key or a password never goes along.",
    ).toEqual([]);
    expect(carried.filter((name) => Object.hasOwn(LEFT_BEHIND, name))).toEqual([]);
    expect(new Set(carried).size).toBe(carried.length);
  });
});

describe("a backup with the books", () => {
  it("brings everything back onto an empty device", async () => {
    const old = await startUsed();
    const fresh = await startOn();
    const before = await contentOf(old);
    expect(Object.entries(before).filter(([, records]) => String(records) === "")).toEqual([]);

    expect(await bringBack(fresh, await save(old, "all"))).toBe(0);
    expect(await contentOf(fresh)).toEqual(before);
    expect(await filesOn(fresh)).toEqual(await named(old));
  });

  it("changes nothing on the device that made it, however often", async () => {
    const device = await startUsed();
    const before = await contentOf(device);
    const backup = await save(device, "all");
    for (const time of ["once", "twice"]) {
      expect(await bringBack(device, backup), time).toBe(0);
      expect(await contentOf(device), time).toEqual(before);
    }
  });

  it("holds nothing of the kinds that are left behind", async () => {
    const { opened } = valueOf(await openGiven(await save(await startUsed(), "all")));
    expect([...opened.records.keys()].filter((name) => Object.hasOwn(LEFT_BEHIND, name))).toEqual(
      [],
    );
  });
});

describe("a backup without the books", () => {
  it("brings back all but the files, and no record that names one", async () => {
    const old = await startUsed();
    const fresh = await startOn();
    const { file, dictionary, ...rest } = await contentOf(old);
    expect([file, dictionary]).not.toContainEqual([]);

    await bringBack(fresh, await save(old, "small"));
    expect(await contentOf(fresh)).toEqual({ ...rest, file: [], dictionary: [] });
  });

  it("leaves the files that are here", async () => {
    const device = await startUsed();
    const before = await contentOf(device);
    await bringBack(device, await save(device, "small"));
    expect(await contentOf(device)).toEqual(before);
  });
});

describe("the growth of the hedgehog", () => {
  it("is the same after a deletion and a backup from before it, here and on an empty device", async () => {
    const device = await startUsed();
    const grown = await growthOn(device);
    expect(grown.tenths).toBeGreaterThan(0);
    const backup = await save(device, "all");

    await removeHistory(device);
    expect(await growthOn(device)).toEqual(grown);
    const after = await save(device, "all");

    await bringBack(device, backup);
    expect(await growthOn(device)).toEqual(grown);
    await bringBack(device, backup);
    expect(await growthOn(device)).toEqual(grown);

    const fresh = await startOn();
    await bringBack(fresh, after);
    expect(await growthOn(fresh)).toEqual(grown);
    await bringBack(fresh, backup);
    expect(await growthOn(fresh)).toEqual(grown);
    await removeHistory(fresh);
    expect(await growthOn(fresh)).toEqual(grown);
  });
});

describe("two devices", () => {
  it("lose nothing of either", async () => {
    const [phone, tablet] = [await startUsed(), await startUsed()];
    const storage = tablet.context.bodyOf(storagePort);
    const [note] = valueOf(await storage.list(NOTE)).records;
    const [book] = valueOf(await storage.list(BOOK)).records.filter((one) => one.isOnShelf);
    if (note === undefined || book === undefined) throw new Error("The saved copies hold none.");
    const changedAt = note.changedAt + 1;
    await storage.change(NOTE, note.id, () => ({ ...note, text: "Written later", changedAt }));
    await storage.change(BOOK, book.id, () => ({ ...book, isOnShelf: false }));

    await bringBack(tablet, await save(phone, "all"));
    expect(valueOf(await storage.read(NOTE, note.id))).toMatchObject({ text: "Written later" });
    expect(valueOf(await storage.read(BOOK, book.id))).toMatchObject({ isOnShelf: true });
  });
});

describe("a backup whose file was changed on the way", () => {
  it("brings back the rest, and no record names what is not there", async () => {
    const old = await startUsed();
    const { large } = valueOf(await findFiles(old.context));
    const [name = ""] = large.names;
    const given = valueOf(await openGiven(await save(old, "all")));
    const files = new Map(given.opened.files).set(name, memoryFile("Something else"));
    const fresh = await startOn();

    const changed = { ...given, opened: { ...given.opened, files } };
    valueOf(await restore(fresh.context, changed, () => undefined));
    const kept = valueOf(await fresh.context.bodyOf(storagePort).list(FILE)).records;
    expect(kept.map(({ id }) => id)).not.toContain(name);
    expect(await filesOn(fresh)).toEqual((await named(old)).filter((one) => one !== name));
  });
});

describe("a backup that somebody else has made", () => {
  it("brings the books, and no cover that would fill the memory of the shelf", async () => {
    const old = await startUsed();
    const [small, giant] = [
      makePage({ width: 20, height: 30, colours: [[9, 9, 9]] }),
      giantPicture(),
    ];
    const drawing = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"/>');
    const { context } = old;
    const books = ["one", "two", "three"];
    for (const [index, picture] of [small, giant, drawing].entries()) {
      const { fingerprint } = valueOf(await context.bodyOf(storedFilesPort).keep(fileOf(picture)));
      const id = books[index] ?? "";
      const cover = { fingerprint, mediaType: "image/png" };
      const edition = { bookId: id, medium: "text", format: "epub", cover } as const;
      valueOf(await context.bodyOf(storagePort).change(EDITION, id, () => edition));
    }
    const fresh = await startOn();
    await bringBack(fresh, await save(old, "all"));
    const { records } = valueOf(await fresh.context.bodyOf(storagePort).list(EDITION));
    const hasCover = books.map((id) => records.find((one) => one.id === id)?.cover !== undefined);
    expect(hasCover).toEqual([true, false, false]);
  });
});

/** A picture that says it has 22,000 by 22,000 points. Nobody has to unpack it to know that. */
function giantPicture(): Uint8Array<ArrayBuffer> {
  const picture = makePage({ width: 20, height: 30, colours: [[9, 9, 9]] });
  const [width, height] = [16, 20]; // where a PNG says it
  for (const at of [width, height]) new DataView(picture.buffer).setUint32(at, 22_000);
  return picture;
}

/** The fingerprints of all files on a device. */
async function filesOn({ context }: Device): Promise<readonly string[]> {
  const files = valueOf(await context.bodyOf(storedFilesPort).list());
  return files.map(({ fingerprint }) => fingerprint).toSorted();
}

/** Those of the files that a record names. */
async function named({ context }: Device): Promise<readonly string[]> {
  const { small, large } = valueOf(await findFiles(context));
  return [...small, ...large.names].toSorted();
}
