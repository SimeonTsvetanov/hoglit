// The dictionaries of the reader while the app runs: which there are, what is being added, and what they say of a word.
import {
  createSubscribers,
  type Failure,
  type ModuleContext,
  type Result,
  type Stored,
} from "@app/core/contracts";
import { DICTIONARY, type Dictionary } from "@app/core/lookup";
import type { GivenFile } from "@app/platform/files";
import { storagePort } from "@app/platform/storage";
import { fetchEnglish } from "./english.ts";
import { keepDictionaries, removeDictionary } from "./keep-dictionaries.ts";
import { type Answer, createLookups } from "./look-up.ts";

/** What is known of them now. */
export interface DictionariesView {
  /** `"unreadable"`: the storage gives nothing, and nobody may say that there are none. */
  readonly state: "reading" | "read" | "unreadable";
  /** The oldest first. With those that are about to go. */
  readonly dictionaries: readonly Stored<Dictionary>[];
  /** The ids of those that "Undo" can bring back. They answer nothing any more. */
  readonly removed: ReadonlySet<string>;
  /** How much of ours is here, from 0 to 1, while it comes; `"reading"` while one is read and kept. */
  readonly adding: number | "reading" | undefined;
  readonly failure: Failure | undefined;
}

/** The dictionaries, and what a reader can do with them. What fails stands in the view. */
export interface Dictionaries {
  readonly current: () => DictionariesView;
  readonly subscribe: (onChange: () => void) => () => void;
  readonly reload: () => Promise<void>;
  /** Adds every dictionary that is in the files. While another one is being added, nothing happens. */
  readonly add: (files: readonly GivenFile[]) => Promise<void>;
  /** Fetches the English one of ours and adds it. */
  readonly addEnglish: () => Promise<void>;
  /** Puts one away. It stays on the device until `endRemovals`, so that `undo` is a matter of a moment. */
  readonly remove: (id: string) => void;
  readonly undo: (id: string) => void;
  /** The place that offered "Undo" has closed: what was put away goes for good. With an id only that one, whose "Undo" has passed. */
  readonly endRemovals: (id?: string) => Promise<void>;
  /** Asks every dictionary for a word. One that has it not is not among the answers. */
  readonly lookUp: (word: string, language: string) => Promise<Result<readonly Answer[]>>;
}

/** Divides them into those that go for good now, which is all that were put away or only the one that is named, and the rest. */
function divide({ dictionaries, removed }: DictionariesView, only?: string) {
  const goes = (id: string): boolean => removed.has(id) && (only ?? id) === id;
  return {
    going: dictionaries.filter(({ id }) => goes(id)),
    staying: dictionaries.filter(({ id }) => !goes(id)),
    waiting: new Set([...removed].filter((id) => !goes(id))),
  };
}

function create(context: ModuleContext): Dictionaries {
  const { view, show, subscribe } = createView();
  const lookups = createLookups(context);

  /** What still goes for good. Whoever reads the list meanwhile would find it there. */
  let ending = Promise.resolve();
  const reload = async (): Promise<void> => {
    await ending;
    show(await readKept(context));
  };

  /** Adds what `bring` answers with, one after the other. */
  async function take(bring: () => Promise<Result<readonly GivenFile[]>>): Promise<void> {
    if (view().adding !== undefined) return;
    show({ adding: "reading", failure: undefined });
    try {
      await endRemovals(); // the same one may be among them
      const files = await bring();
      show({ adding: "reading" });
      const kept = files.ok ? await keepDictionaries(context, files.value) : files;
      if (kept.ok) await reload();
      else show({ failure: kept.error });
    } finally {
      show({ adding: undefined });
    }
  }

  async function endRemovals(only?: string): Promise<void> {
    const { going, staying, waiting } = divide(view(), only);
    if (going.length > 0) {
      show({ removed: waiting, dictionaries: staying });
      ending = ending.then(async () => {
        for (const { id } of going) lookups.close(id);
        const refused = await removeAll(context, going);
        if (refused) show({ ...(await readKept(context)), failure: refused });
      });
    }
    await ending;
  }

  return {
    current: view,
    subscribe,
    reload,
    add: (files) => take(() => Promise.resolve({ ok: true, value: files })),
    addEnglish: () =>
      take(() =>
        bringEnglish((part) => {
          show({ adding: part });
        }),
      ),
    remove: (id) => {
      show({ removed: new Set([...view().removed, id]), failure: undefined });
    },
    undo: (id) => {
      show({ removed: new Set([...view().removed].filter((one) => one !== id)) });
    },
    endRemovals,
    lookUp: (word, language) => {
      const asked = view().dictionaries.filter(({ id }) => !view().removed.has(id));
      return lookups.lookUp(asked, word, language);
    },
  };
}

async function bringEnglish(onPart: (part: number) => void): Promise<Result<readonly GivenFile[]>> {
  const file = await fetchEnglish(onPart);
  return file.ok ? { ok: true, value: [file.value] } : file;
}

async function readKept({ bodyOf }: ModuleContext): Promise<Partial<DictionariesView>> {
  const kept = await bodyOf(storagePort).list(DICTIONARY);
  if (!kept.ok) return { state: "unreadable", failure: kept.error };
  const { records, unread } = kept.value;
  const dictionaries = records.toSorted((one, other) => one.addedAt - other.addedAt);
  return { state: "read", dictionaries, failure: unread[0]?.error };
}

/** Removes them, one after the other. Returns the last reason why one could not go. */
async function removeAll(
  context: ModuleContext,
  going: DictionariesView["dictionaries"],
): Promise<Failure | undefined> {
  let refused: Failure | undefined;
  for (const dictionary of going) {
    const gone = await removeDictionary(context, dictionary);
    if (!gone.ok) refused = gone.error;
  }
  return refused;
}

function createView() {
  let view: DictionariesView = {
    state: "reading",
    dictionaries: [],
    removed: new Set(),
    adding: undefined,
    failure: undefined,
  };
  const subscribers = createSubscribers((cause) => {
    console.error("A function given to subscribe of the dictionaries failed. Repair it:", cause);
  });
  return {
    view: () => view,
    subscribe: subscribers.add,
    show: (change: Partial<DictionariesView>): void => {
      view = { ...view, ...change };
      subscribers.callAll();
    },
  };
}

/** One list for each storage, so that a test with a storage of its own has dictionaries of its own. */
const lists = new WeakMap<object, Dictionaries>();

/** Returns the dictionaries of this app. */
export function dictionariesOf(context: ModuleContext): Dictionaries {
  const storage = context.bodyOf(storagePort);
  const known = lists.get(storage) ?? create(context);
  lists.set(storage, known);
  return known;
}
