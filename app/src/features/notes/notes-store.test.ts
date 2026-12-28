// What is kept, what is told, and what comes back.
import { valueOf } from "@app/core/contracts/kit";
import { NOTE } from "@app/core/notes";
import { describe, expect, it } from "vitest";
import { madeUpNote, placeAt } from "@app/core/notes/kit";
import { createNotesStore, type NewNote, notesOf } from "./notes-store.ts";
import { type MadeUpApp, startApp } from "./test/made-up-app.ts";

const HIGHLIGHT: NewNote = {
  bookId: "walden",
  editionId: "walden",
  what: "highlight",
  from: placeAt(0, 0),
  to: placeAt(0, 9),
  quote: "The sea.",
  colour: "yellow",
};
const FULL = { ok: false, error: { code: "STORAGE_FULL" } } as const;

/** Returns what the storage holds, as the next start of the app finds it. */
const kept = async ({ storage }: MadeUpApp) => valueOf(await storage.list(NOTE)).records;

/** Starts the app with one highlight in it. */
async function startWithOne() {
  const app = startApp();
  const store = createNotesStore(app.context);
  await store.reload();
  const id = valueOf(await store.add(HIGHLIGHT));
  return { app, store, id };
}

describe("the notes", () => {
  it("are kept with the moment, shown at once, and told", async () => {
    const { app, store, id } = await startWithOne();
    expect(await kept(app)).toEqual(store.current().notes);
    expect(store.current().notes).toMatchObject([{ ...HIGHLIGHT, id }]);
    expect(app.told).toEqual([`added ${id}`]);
  });

  it("take another colour and a text, and an empty text takes it away again", async () => {
    const { app, store, id } = await startWithOne();
    await store.change(id, { colour: "pink" });
    await store.change(id, { text: "Mine" });
    expect(await kept(app)).toMatchObject([{ colour: "pink", text: "Mine", quote: "The sea." }]);
    await store.change(id, { text: " \n" });
    expect((await kept(app))[0]?.text).toBeUndefined();
    expect(app.told.slice(1)).toEqual([`edited ${id}`, `edited ${id}`, `edited ${id}`]);
  });

  it("go at once and come back whole, as long as the place that offers it is open", async () => {
    const { app, store, id } = await startWithOne();
    const [before] = await kept(app);
    await store.remove(id);
    expect(await kept(app)).toEqual([]);
    await store.undo(id);
    expect(await kept(app)).toEqual([before]);
    expect(app.told).toEqual([`added ${id}`, `deleted ${id}`, `edited ${id}`]);
    await store.remove(id);
    store.forgetRemoved();
    await store.undo(id);
    expect(await kept(app)).toEqual([]);
  });

  it('are forgotten one by one, as the "Undo" of each passes', async () => {
    const { app, store, id } = await startWithOne();
    const other = valueOf(await store.add({ ...HIGHLIGHT, quote: "The shore." }));
    await store.remove(id);
    await store.remove(other);
    store.forgetRemoved(id);
    expect([...store.current().removed.keys()]).toEqual([other]);
    await store.undo(id);
    await store.undo(other);
    expect(await kept(app)).toMatchObject([{ quote: "The shore." }]);
  });

  it("do not come back because a text was still being written when they were removed", async () => {
    const { app, store, id } = await startWithOne();
    await store.remove(id);
    expect(await store.change(id, { text: "late" })).toBeUndefined();
    expect(await kept(app)).toEqual([]);
  });

  it("show nothing that the storage refused, and say why", async () => {
    const app = startApp({ change: () => Promise.resolve(FULL) });
    const store = createNotesStore(app.context);
    await store.reload();
    expect(await store.add(HIGHLIGHT)).toEqual(FULL);
    expect(store.current().notes).toEqual([]);
    expect(app.told).toEqual([]);
  });

  it("are not said to be none when the storage gives nothing", async () => {
    const app = startApp({ list: () => Promise.resolve(FULL) });
    const store = createNotesStore(app.context);
    await store.reload();
    expect(store.current()).toMatchObject({ state: "unreadable", failure: FULL.error });
  });

  it("are the same for every screen of an app, and others in another app", () => {
    const { context } = startApp();
    expect(notesOf(context)).toBe(notesOf(context));
    expect(notesOf(startApp().context)).not.toBe(notesOf(context));
  });

  it("show what another window has kept, after they are read anew", async () => {
    const app = startApp();
    const store = createNotesStore(app.context);
    await store.reload();
    const { id, version, ...fields } = madeUpNote();
    await app.storage.change(NOTE, id, () => fields);
    await store.reload();
    expect(store.current().notes).toEqual([{ id, version, ...fields }]);
  });
});
