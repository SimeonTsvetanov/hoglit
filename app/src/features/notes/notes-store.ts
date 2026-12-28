// All notes of the reader while the app runs, for every screen that shows some: they are read once, and what one screen changes the
// others see at once.
import {
  createSubscribers,
  type EventPayload,
  type Failure,
  type ModuleContext,
  type Result,
} from "@app/core/contracts";
import { type KeptNote, NOTE, type Note } from "@app/core/notes";
import { storagePort } from "@app/platform/storage";

/** What is known of the notes now. */
export interface NotesView {
  /** `"unreadable"`: the storage gives nothing, and nobody may say that there are no notes. */
  readonly state: "reading" | "read" | "unreadable";
  readonly notes: readonly KeptNote[];
  /** Those that were removed and can still come back, by their id: a list shows "Undo" in their place until it closes. */
  readonly removed: ReadonlyMap<string, KeptNote>;
  /** Why some notes are missing. */
  readonly failure: Failure | undefined;
}

/** What a reader decides about a new note. When it is made, the store knows. */
export type NewNote = Omit<Note, "madeAt" | "changedAt">;

/** The notes, and what a reader can do with them. Whatever could not be kept is returned, and then nothing has changed. */
export interface NotesStore {
  readonly current: () => NotesView;
  readonly subscribe: (onChange: () => void) => () => void;
  /** Reads everything anew: another window may have changed something. */
  readonly reload: () => Promise<void>;
  /** Keeps a new note and returns its id. */
  readonly add: (note: NewNote) => Promise<Result<string>>;
  /** Gives a note another colour or another text. An empty text takes the text away and leaves the mark. */
  readonly change: (
    id: string,
    change: Partial<Pick<Note, "colour" | "text">>,
  ) => Promise<Failure | undefined>;
  /** Removes a note at once. `undo` brings it back until `forgetRemoved` is called. */
  readonly remove: (id: string) => Promise<Failure | undefined>;
  readonly undo: (id: string) => Promise<Failure | undefined>;
  /** The place that offered "Undo" has closed. With an id only the "Undo" of that note has passed. */
  readonly forgetRemoved: (id?: string) => void;
}

/** Creates the store. It has read nothing before the first `reload`. */
export function createNotesStore(context: ModuleContext): NotesStore {
  const storage = context.bodyOf(storagePort);
  const view = createView();
  const tell = (noteId: string, change: EventPayload<"note.changed">["change"]): void => {
    context.send("note.changed", { noteId, change });
  };

  /** Writes a note, and shows it in the place of the one with its id. */
  async function write(id: string, fields: Note): Promise<Failure | undefined> {
    const kept = await storage.change(NOTE, id, () => fields);
    if (!kept.ok) return kept.error;
    view.put({ ...fields, id, version: NOTE.version });
    return undefined;
  }

  return {
    current: view.current,
    subscribe: view.subscribe,
    reload: async () => {
      const kept = await storage.list(NOTE);
      if (kept.ok) {
        const { records, unread } = kept.value;
        view.show({ state: "read", notes: records, failure: unread[0]?.error });
      } else view.show({ state: "unreadable", failure: kept.error });
    },
    add: async (note) => {
      const id = crypto.randomUUID();
      const now = Date.now();
      const refused = await write(id, { ...note, madeAt: now, changedAt: now });
      if (refused !== undefined) return { ok: false, error: refused };
      tell(id, "added");
      return { ok: true, value: id };
    },
    change: async (id, change) => {
      const before = view.current().notes.find((note) => note.id === id);
      if (before === undefined) return undefined; // removed meanwhile: a late change must not bring it back
      const refused = await write(id, tidy({ ...fieldsOf(before), ...change }));
      if (refused === undefined) tell(id, "edited");
      return refused;
    },
    remove: async (id) => {
      const gone = await storage.remove(NOTE, id);
      if (!gone.ok) return gone.error;
      if (view.takeAway(id)) tell(id, "deleted");
      return undefined;
    },
    undo: async (id) => {
      const note = view.current().removed.get(id);
      if (note === undefined) return undefined;
      const refused = await write(id, fieldsOf(note));
      if (refused === undefined) tell(id, "edited"); // not "added": the statistics would count it a second time
      return refused;
    },
    forgetRemoved: (id) => {
      const { removed } = view.current();
      if (id === undefined ? removed.size > 0 : removed.has(id)) {
        view.show({
          removed: new Map([...removed].filter(([one]) => id !== undefined && one !== id)),
        });
      }
    },
  };
}

/** What is shown of the notes, and who is told when that changes. */
function createView() {
  let view: NotesView = { state: "reading", notes: [], removed: new Map(), failure: undefined };
  const subscribers = createSubscribers((cause) => {
    console.error("A function given to subscribe of the notes failed. Repair it:", cause);
  });
  const show = (change: Partial<NotesView>): void => {
    view = { ...view, ...change };
    subscribers.callAll();
  };
  const without = (id: string): readonly KeptNote[] => view.notes.filter((note) => note.id !== id);
  return {
    current: () => view,
    subscribe: subscribers.add,
    show,
    put: (note: KeptNote): void => {
      const removed = new Map(view.removed);
      removed.delete(note.id);
      show({ notes: [...without(note.id), note], removed });
    },
    /** Returns whether it was there. */
    takeAway: (id: string): boolean => {
      const note = view.notes.find((one) => one.id === id);
      if (note === undefined) return false;
      show({ notes: without(id), removed: new Map([...view.removed, [id, note]]) });
      return true;
    },
  };
}

function fieldsOf(note: KeptNote): Note {
  const { bookId, editionId, what, from, to, quote, colour, text, madeAt, changedAt } = note;
  return { bookId, editionId, what, from, to, quote, colour, text, madeAt, changedAt };
}

/** An empty text is none, and the moment is that of the change. */
function tidy({ text, ...note }: Note): Note {
  const isEmpty = text === undefined || text.trim() === "";
  return { ...note, changedAt: Date.now(), text: isEmpty ? undefined : text };
}

/** One store for each storage, so that a test with a storage of its own has notes of its own. */
const stores = new WeakMap<object, NotesStore>();

/** Returns the notes of this app. */
export function notesOf(context: ModuleContext): NotesStore {
  const storage = context.bodyOf(storagePort);
  const known = stores.get(storage);
  if (known !== undefined) return known;
  const store = createNotesStore(context);
  stores.set(storage, store);
  return store;
}
