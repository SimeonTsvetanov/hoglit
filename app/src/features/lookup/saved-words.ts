// The words that the reader has looked up, for the sheet and for the list: what one of them changes the other sees at once.
import {
  createSubscribers,
  type Failure,
  type ModuleContext,
  type Result,
} from "@app/core/contracts";
import { type KeptWord, SAVED_WORD, type SavedWord } from "@app/core/lookup";
import { foldText } from "@app/core/text";
import { storagePort } from "@app/platform/storage";

/** What is known of them now. */
export interface WordsView {
  /** `"unreadable"`: the storage gives nothing, and nobody may say that there are no words. */
  readonly state: "reading" | "read" | "unreadable";
  readonly words: readonly KeptWord[];
  /** Those that were removed and can still come back, by their id. */
  readonly removed: ReadonlyMap<string, KeptWord>;
  readonly failure: Failure | undefined;
}

/** The words, and what can be done with them. */
export interface SavedWords {
  readonly current: () => WordsView;
  readonly subscribe: (onChange: () => void) => () => void;
  readonly reload: () => Promise<void>;
  /**
   * Keeps a word that was looked up, and returns its id. The same word of the same book is there once, with the sentence in which
   * it was looked up last.
   */
  readonly remember: (word: Omit<SavedWord, "savedAt">) => Promise<Result<string>>;
  /** Removes one at once. `undo` brings it back until `forgetRemoved` is called. */
  readonly remove: (id: string) => Promise<Failure | undefined>;
  readonly undo: (id: string) => Promise<Failure | undefined>;
  /** The place that offered "Undo" has closed. With an id only the "Undo" of that word has passed. */
  readonly forgetRemoved: (id?: string) => void;
}

/** Tells whether two words are one in the list. */
const isSame = (one: Omit<SavedWord, "savedAt">, other: Omit<SavedWord, "savedAt">): boolean =>
  one.bookId === other.bookId &&
  foldText(one.headword ?? one.word) === foldText(other.headword ?? other.word);

function create({ bodyOf }: ModuleContext): SavedWords {
  const storage = bodyOf(storagePort);
  let view: WordsView = { state: "reading", words: [], removed: new Map(), failure: undefined };
  const subscribers = createSubscribers((cause) => {
    console.error("A function given to subscribe of the saved words failed. Repair it:", cause);
  });
  const show = (change: Partial<WordsView>): void => {
    view = { ...view, ...change };
    subscribers.callAll();
  };
  const without = (id: string): readonly KeptWord[] => view.words.filter((word) => word.id !== id);

  async function write(id: string, fields: SavedWord): Promise<Failure | undefined> {
    const kept = await storage.change(SAVED_WORD, id, () => fields);
    if (!kept.ok) return kept.error;
    const removed = new Map(view.removed);
    removed.delete(id);
    show({ words: [...without(id), { ...fields, id, version: SAVED_WORD.version }], removed });
    return undefined;
  }

  async function reload(): Promise<void> {
    const kept = await storage.list(SAVED_WORD);
    if (kept.ok) {
      const { records, unread } = kept.value;
      show({ state: "read", words: records, failure: unread[0]?.error });
    } else show({ state: "unreadable", failure: kept.error });
  }

  return {
    current: () => view,
    subscribe: subscribers.add,
    reload,
    remember: async (word) => {
      if (view.state !== "read") await reload();
      const known = view.words.find((one) => isSame(one, word));
      const id = known?.id ?? crypto.randomUUID();
      const refused = await write(id, { ...word, savedAt: Date.now() });
      return refused === undefined ? { ok: true, value: id } : { ok: false, error: refused };
    },
    remove: async (id) => {
      const word = view.words.find((one) => one.id === id);
      const gone = await storage.remove(SAVED_WORD, id);
      if (!gone.ok) return gone.error;
      if (word) show({ words: without(id), removed: new Map([...view.removed, [id, word]]) });
      return undefined;
    },
    undo: async (id) => {
      const word = view.removed.get(id);
      return word === undefined ? undefined : write(id, fieldsOf(word));
    },
    forgetRemoved: (id) => {
      const { removed } = view;
      if (id === undefined ? removed.size > 0 : removed.has(id)) {
        show({ removed: new Map([...removed].filter(([one]) => id !== undefined && one !== id)) });
      }
    },
  };
}

function fieldsOf(kept: KeptWord): SavedWord {
  const { word, headword, meaning, sentence, bookId, editionId, place, savedAt } = kept;
  return { word, headword, meaning, sentence, bookId, editionId, place, savedAt };
}

/** One list for each storage, so that a test with a storage of its own has words of its own. */
const lists = new WeakMap<object, SavedWords>();

/** Returns the words of this app. */
export function savedWordsOf(context: ModuleContext): SavedWords {
  const storage = context.bodyOf(storagePort);
  const known = lists.get(storage) ?? create(context);
  lists.set(storage, known);
  return known;
}
