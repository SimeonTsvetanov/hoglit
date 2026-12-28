// What the reader has chosen for the pages of one book, while its pages or the sheet "Text" are open: read from the storage
// once, and changed at once in both of them.
import {
  createSubscribers,
  type Failure,
  type ModuleContext,
  type Result,
} from "@app/core/contracts";
import {
  changeSettings,
  READER_SETTINGS_ID,
  READING_SETTINGS,
  type ReadingSettings,
  settingsOfOneBook,
  settleSettings,
} from "@app/core/library";
import { saveChoice, type StoragePort, storagePort } from "@app/platform/storage";

/** The settings of one book, for one of those who use them. */
export interface TextSettings {
  /** Resolves when they are read. What cannot be read counts as never chosen: a book has to open all the same. */
  readonly ready: Promise<void>;
  /** A field that is missing was never chosen. The same object until something changes. */
  readonly current: () => ReadingSettings;
  readonly subscribe: (onChange: () => void) => () => void;
  /** Shows a choice everywhere at once, and then keeps it for this book and for the next new one. */
  readonly choose: (change: ReadingSettings) => Promise<Result<void>>;
  /** Only shows a choice everywhere, for a thumb that still moves: `choose` follows when it rests. */
  readonly show: (change: ReadingSettings) => void;
  /** Gives a book that is opened for the first time a record, so that no choice in another book changes it any more. */
  readonly keepForBook: () => Promise<void>;
  /** Hears of no choice any more. */
  readonly end: () => void;
}

/** Hears of a choice that was made in a book, or in none. */
type HearChoice = (change: ReadingSettings, madeIn: string | undefined) => void;

/** Those who use settings now: the pages, the sheet, or both. */
const inUse = new Set<HearChoice>();

const showEverywhere: HearChoice = (change, madeIn) => {
  for (const tell of [...inUse]) tell(change, madeIn);
};

/** Reads the settings of a book. Without a book they are those with which a new one begins. */
export function openTextSettings(
  { bodyOf }: ModuleContext,
  bookId: string | undefined,
): TextSettings {
  const storage = bodyOf(storagePort);
  const subscribers = createSubscribers((cause) => {
    console.error("A function given to subscribe of the text settings failed. Repair it:", cause);
  });
  let reader: ReadingSettings = {};
  let book: ReadingSettings | undefined;
  let isNewBook = false;
  let current: ReadingSettings = {};
  const settle = (): void => {
    current = settleSettings(reader, book);
    subscribers.callAll();
  };

  const read = async (): Promise<void> => {
    const [ofReader, ofBook] = await Promise.all([
      storage.read(READING_SETTINGS, READER_SETTINGS_ID),
      bookId === undefined ? undefined : storage.read(READING_SETTINGS, bookId),
    ]);
    if (ofReader.ok) reader = ofReader.value ?? {};
    if (ofBook?.ok) {
      book = ofBook.value;
      isNewBook = book === undefined;
    }
    settle();
  };

  const hear: HearChoice = (change, madeIn) => {
    if (madeIn === bookId && bookId !== undefined) {
      book = changeSettings(book ?? settingsOfOneBook(reader), settingsOfOneBook(change));
    }
    reader = changeSettings(reader, change);
    settle();
  };
  inUse.add(hear);

  return {
    ready: read(),
    current: () => current,
    subscribe: subscribers.add,
    show: (change) => {
      showEverywhere(change, bookId);
    },
    choose: (change) => {
      showEverywhere(change, bookId);
      return keepChoice(storage, bookId, change);
    },
    keepForBook: async () => {
      if (bookId === undefined || !isNewBook) return;
      isNewBook = false;
      book ??= settingsOfOneBook(reader);
      // A storage that refuses changes nothing for this reading, and the next one tries again.
      await storage.change(READING_SETTINGS, bookId, (before) =>
        changeSettings(book, before ?? {}),
      );
    },
    end: () => {
      inUse.delete(hear);
    },
  };
}

/** Writes a choice into the record of the reader and, when a book remembers it for itself, into that of the book. */
async function keepChoice(
  storage: StoragePort,
  bookId: string | undefined,
  change: ReadingSettings,
): Promise<Result<void>> {
  const ofBook = settingsOfOneBook(change);
  const kept = await Promise.all([
    keepIn(storage, READER_SETTINGS_ID, change),
    ...(bookId === undefined || Object.keys(ofBook).length === 0
      ? []
      : [keepIn(storage, bookId, ofBook)]),
  ]);
  const failure = kept
    .map((one): Failure | undefined => (one.ok ? undefined : one.error))
    .find(Boolean);
  return failure === undefined ? { ok: true, value: undefined } : { ok: false, error: failure };
}

/** Changes one record. A damaged one makes room, as for every choice of the reader. */
async function keepIn(
  storage: StoragePort,
  id: string,
  change: ReadingSettings,
): Promise<Result<void>> {
  const saved = await storage.change(READING_SETTINGS, id, (before) =>
    changeSettings(before, change),
  );
  if (saved.ok || saved.error.code !== "RECORD_DAMAGED") return saved;
  return saveChoice(storage, { kind: READING_SETTINGS, id, fields: () => change });
}
