// What "Delete my reading history" leaves of everything that the app can store. It runs over the saved copies of all
// storage steps, which hold a book on the shelf, one that was taken off, and facts of every sort. Whoever adds a kind is
// asked here whether it says what was read; the reasons are in docs/adr/001-what-a-reader-keeps.md, "What stays when
// something is deleted". The sums and the refusals are tested beside the code, in app/src/shell/recorder.
import { globSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadBuiltModules } from "../../scripts/generate/built-modules.ts";
import { CONFIG_FILE, parseConfig } from "../../scripts/structure/config.ts";
import { deleteHistory } from "../src/shell/recorder/index.ts";
import { prefixOf, readSavedCopies } from "./saved-copies.ts";
import { startInMemory } from "./start-in-memory.ts";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));

/** The two books of the saved copies. */
const [ON_SHELF, TAKEN_OFF] = [/^c83f5bf7/, /^5d1f0c6a/];

type Fields = Readonly<Record<string, unknown>>;

/** Says for a record whether it stays exactly as it was, or `"counted"` for the one that is written anew. */
const LEFT: Readonly<Record<string, "counted" | ((id: string, record: Fields) => boolean)>> = {
  arrival: () => true,
  book: (id) => ON_SHELF.test(id),
  bookListChoice: () => true,
  bookNumber: () => false,
  companionName: () => true,
  dailyGoal: () => true,
  reminder: () => true,
  swappedPages: () => true,
  earlierGrowth: "counted",
  edition: (_id, { bookId }) => ON_SHELF.test(String(bookId)),
  fact: (_id, { what }) => what === "companion.renamed" || what === "look.changed",
  file: () => true,
  firstRun: () => true,
  hint: () => true,
  language: () => true,
  look: () => true,
  openSession: () => false,
  ownFont: () => true,
  ownPageColours: () => true,
  ownShelf: () => true,
  persistenceRequest: () => true,
  personalSwitch: () => true,
  // The recording of the saved copy belongs to no book, so it is as one that was taken off.
  signedIn: () => true,
  playbackSpeed: (id) => ON_SHELF.test(id),
  recordingSound: (id) => ON_SHELF.test(id),
  place: (id) => ON_SHELF.test(id),
  readingVoice: () => true,
  readingSettings: (id) => id === "app" || ON_SHELF.test(id),
  reward: () => true,
  roomThing: () => true,
  openedFinds: () => true,
  outfit: () => true,
  voyage: () => true,
  cabinColours: () => true,
  note: () => true,
  dictionary: () => true,
  savedWord: () => true,
  session: () => false,
  unshownBook: () => true,
  yearGoal: () => true,
};

const paths = globSync("{app,edge,packages/*}/src/**/*.ts", { cwd: ROOT });
const { layers } = parseConfig(readFileSync(`${ROOT}/${CONFIG_FILE}`, "utf8"));
const modules = await loadBuiltModules({ root: ROOT, paths, layers });
const kindNames = modules.flatMap((module) => module.kinds.map(({ kind }) => kind.name));

// A later step may have a newer copy of the same record: the last one wins, as on a device.
const before = new Map(readSavedCopies(ROOT).flatMap(({ cells }) => [...cells]));
const after = new Map(before);
const { registry } = await startInMemory({ cells: after });
const deleted = await deleteHistory(registry.contextOf("shell.recorder"));

/** Returns the records of a kind as JSON texts, by id. */
function recordsOf(cells: ReadonlyMap<string, string>, kindName: string): Map<string, string> {
  const prefix = prefixOf(kindName);
  const own = [...cells].filter(([key]) => key.startsWith(prefix));
  return new Map(own.map(([key, text]) => [key.slice(prefix.length), text]));
}

describe("deleting the reading history", () => {
  it("works on everything that the app has ever stored", () => {
    expect(deleted).toEqual({ ok: true, value: undefined });
    const books = [...recordsOf(before, "book").keys()];
    expect(books.filter((id) => TAKEN_OFF.test(id))).toHaveLength(1);
  });

  // Not the other way round: without a module that can be removed, the line of its kind would fail here.
  it("is decided for every kind", () => {
    expect(
      kindNames.filter((name) => !Object.hasOwn(LEFT, name)),
      "Does the new kind say what was read, or when? Then delete it in app/src/shell/recorder/what-goes.ts and say so " +
        "in the table of docs/adr/001-what-a-reader-keeps.md. Either way it gets its line in LEFT.",
    ).toEqual([]);
  });

  it.each(Object.entries(LEFT))("leaves of %s what it should", (kindName, stays) => {
    const [old, left] = [recordsOf(before, kindName), recordsOf(after, kindName)];
    expect(old.size).toBeGreaterThan(0);
    if (stays === "counted") {
      expect([...left.keys()]).toEqual([...old.keys()]);
      expect(left).not.toEqual(old);
      return;
    }
    const expected = [...old].filter(([id, text]) => stays(id, JSON.parse(text) as Fields));
    expect([...left]).toEqual(expected);
  });
});
