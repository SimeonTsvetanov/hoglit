// Loads the lists that come with the app (lists/, made by `pnpm lists:write`), each once.
import { type FreeBook, type FreeBookRow, type Medium, readRows } from "./free-book.ts";

/** The languages for which there is a list. */
export const LIST_LANGUAGES = ["bg", "en"] as const;

/** Names one of them. */
export type ListLanguage = (typeof LIST_LANGUAGES)[number];

interface ListFile {
  readonly default: unknown;
}

const FILES: Readonly<Record<Medium, Record<ListLanguage, () => Promise<ListFile>>>> = {
  text: {
    bg: () => import("./lists/reading-bg.json"),
    en: () => import("./lists/reading-en.json"),
  },
  audio: {
    bg: () => import("./lists/listening-bg.json"),
    en: () => import("./lists/listening-en.json"),
  },
};

const loaded = new Map<string, Promise<readonly FreeBook[]>>();

/** Returns the books of one list, those first that most people take. A list that did not load is asked for again the next time. */
export function loadList(medium: Medium, language: ListLanguage): Promise<readonly FreeBook[]> {
  const name = `${medium} ${language}`;
  const known = loaded.get(name);
  if (known) return known;
  const loading = FILES[medium][language]().then((file) =>
    // What our own script has written; load-lists.test.ts reads all of it.
    readRows(file.default as readonly FreeBookRow[], { medium, language }),
  );
  loaded.set(name, loading);
  loading.catch(() => loaded.delete(name));
  return loading;
}
