// The words without a browser: a memory storage, a page that has only `lang`, and word files that load when told to.
import {
  type AppLanguage,
  INTERNAL_ID,
  type ModuleContext,
  type WordFile,
  type WordFiles,
} from "@app/core/contracts";
import { platformStorage, type StoragePort, storagePort } from "@app/platform/storage";
import { createMemoryStorage } from "@app/platform/storage/memory";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { startRegistry } from "../registry/index.ts";
import { shellWords } from "./module.ts";
import { startWords } from "./words-store.ts";

const KEY = `${INTERNAL_ID}:language:app`;
const SAVED = { ok: true, value: undefined };
const BLOCKED = { ok: false, error: { code: "STORAGE_BLOCKED" } } as const;

const page = { documentElement: { lang: "" } };

beforeEach(() => {
  page.documentElement.lang = "";
  vi.stubGlobal("document", page);
  speak("en-US");
});

/** Sets the languages of the device, the reader's favourite first. */
function speak(...tags: string[]): void {
  vi.stubGlobal("navigator", { languages: tags });
}

/** The context of this module as the registry gives it: only what the real manifest names can be used. */
const contextOver = (storage: StoragePort): ModuleContext =>
  startRegistry({
    modules: [platformStorage, shellWords],
    bodies: [storagePort.bind(storage)],
    dormant: new Set(),
    hasPro: false,
    personalOff: new Set(),
    savePersonal: () => Promise.reject(new Error("No switch moves in these tests")),
  }).contextOf("shell.words");

/** Starts the words on a device that holds these cells. */
const startOn = (cells = new Map<string, string>()) =>
  startWords(contextOver(createMemoryStorage({ cells })));

const cellsWith = (language: string) =>
  new Map([[KEY, JSON.stringify({ id: "app", version: 2, language })]]);

/** Word files that load at once: one text, which says its language. */
const filesOf = (name: string): WordFiles<"title"> => ({
  en: () => Promise.resolve({ default: { title: `${name} in English` } }),
  bg: () => Promise.resolve({ default: { title: `${name} на български` } }),
});

/** A file that is on its way until the test says how that ends. */
function holdFile(text: string) {
  const { promise, resolve, reject } = Promise.withResolvers<{
    readonly default: WordFile<"title">;
  }>();
  const arrive = (): void => {
    resolve({ default: { title: text } });
  };
  return { load: () => promise, arrive, fail: reject };
}

describe("the language at the start", () => {
  it("is the saved one, whatever the device speaks", async () => {
    speak("en-US");
    const { words, failure } = await startOn(cellsWith("bg"));
    expect(words.language()).toBe("bg");
    expect(page.documentElement.lang).toBe("bg");
    expect(failure).toBeUndefined();
  });

  it.each([
    ["bg-BG", "bg"],
    ["de", "en"],
  ])("without a saved one follows the device: %s → %s", async (tag, language) => {
    speak(tag);
    const { words } = await startOn();
    expect(words.language()).toBe(language);
    expect(page.documentElement.lang).toBe(language);
  });

  it("follows the device when the saved one cannot be read, and says why", async () => {
    speak("bg");
    const { words, failure } = await startOn(cellsWith("klingon"));
    expect(words.language()).toBe("bg");
    expect(failure).toMatchObject({ code: "RECORD_DAMAGED" });
  });
});

describe("load", () => {
  it("brings the texts of one module, in the language in use only", async () => {
    const { words } = await startOn();
    const shelf = { ...filesOf("Shelf"), bg: vi.fn(filesOf("Shelf").bg) };
    expect(words.textsOf(shelf)).toBeUndefined();
    await words.load(shelf);
    expect(words.textsOf(shelf)).toEqual({ title: "Shelf in English" });
    expect(words.textsOf(filesOf("Shelf"))).toBeUndefined();
    expect(shelf.bg).not.toHaveBeenCalled();
  });

  it("loads a file once", async () => {
    const { words } = await startOn();
    const en = vi.fn(filesOf("Shelf").en);
    const shelf = { ...filesOf("Shelf"), en };
    await words.load(shelf);
    await words.load(shelf);
    expect(en).toHaveBeenCalledOnce();
  });

  it("rejects when a file does not come, and asks for it again at the next call", async () => {
    const { words } = await startOn();
    const en = vi
      .fn(filesOf("Shelf").en)
      .mockRejectedValueOnce(new TypeError("Failed to fetch dynamically imported module"));
    const shelf = { ...filesOf("Shelf"), en };
    await expect(words.load(shelf)).rejects.toThrow("Failed to fetch");
    expect(words.textsOf(shelf)).toBeUndefined();
    await words.load(shelf);
    expect(words.textsOf(shelf)).toEqual({ title: "Shelf in English" });
  });

  it("brings the new language when it changes while the file is on its way", async () => {
    const { words } = await startOn();
    const english = holdFile("Late");
    const shelf = { ...filesOf("Рафт"), en: english.load };
    const loading = words.load(shelf);
    expect(await words.choose("bg")).toEqual(SAVED);
    english.arrive();
    await loading;
    expect(words.textsOf(shelf)).toEqual({ title: "Рафт на български" });
  });

  it("does not reject for the old language when the new one is here", async () => {
    const { words } = await startOn();
    const english = holdFile("Late");
    const shelf = { ...filesOf("Shelf"), en: english.load };
    const loading = words.load(shelf);
    expect(await words.choose("bg")).toEqual(SAVED);
    english.fail(new TypeError("Failed to fetch"));
    await loading;
    expect(words.textsOf(shelf)).toEqual({ title: "Shelf на български" });
  });
});

describe("choose", () => {
  it("changes the texts, the page and the storage", async () => {
    const cells = new Map<string, string>();
    const { words } = await startOn(cells);
    const shelf = filesOf("Shelf");
    await words.load(shelf);

    expect(await words.choose("bg")).toEqual(SAVED);
    expect(words.language()).toBe("bg");
    expect(words.textsOf(shelf)).toEqual({ title: "Shelf на български" });
    expect(page.documentElement.lang).toBe("bg");
    expect((await startOn(cells)).words.language()).toBe("bg");
  });

  it("changes nothing until every text is there", async () => {
    const { words } = await startOn();
    const bulgarian = holdFile("Рафт");
    const shelf = { ...filesOf("Shelf"), bg: bulgarian.load };
    await words.load(shelf);
    const choosing = words.choose("bg");
    expect(words.language()).toBe("en");
    expect(words.textsOf(shelf)).toEqual({ title: "Shelf in English" });

    const seen: AppLanguage[] = [];
    words.subscribe(() => seen.push(words.language()));
    bulgarian.arrive();
    await choosing;
    expect(seen).toEqual(["bg"]);
    expect(words.textsOf(shelf)).toEqual({ title: "Рафт" });
  });

  it("waits also for a module that asks for its texts meanwhile", async () => {
    const { words } = await startOn();
    const bulgarian = holdFile("Рафт");
    const [shelf, settings] = [{ ...filesOf("Shelf"), bg: bulgarian.load }, filesOf("Settings")];
    await words.load(shelf);
    const choosing = words.choose("bg");
    await words.load(settings);
    bulgarian.arrive();
    await choosing;
    expect(words.textsOf(settings)).toEqual({ title: "Settings на български" });
  });

  // The file of the shelf arrives, and so many steps later the settings ask for theirs: always before, at or after the
  // moment of the change, and never between the last look at what is missing and the change itself.
  it.each([0, 1, 2, 3, 4, 5, 6])(
    "leaves no module without its texts when one asks %i steps after the last file",
    async (steps) => {
      const { words } = await startOn();
      const bulgarian = holdFile("Рафт");
      const [shelf, settings] = [{ ...filesOf("Shelf"), bg: bulgarian.load }, filesOf("Settings")];
      await words.load(shelf);
      const choosing = words.choose("bg");
      bulgarian.arrive();
      for (let step = 0; step < steps; step += 1) await Promise.resolve();
      await Promise.all([words.load(settings), choosing]);
      expect(words.textsOf(settings)).toEqual({ title: "Settings на български" });
    },
  );

  it("brings the texts also to a module whose own did not load", async () => {
    const { words } = await startOn();
    const shelf = { ...filesOf("Shelf"), en: () => Promise.reject(new TypeError("No network")) };
    await expect(words.load(shelf)).rejects.toThrow("No network");
    expect(await words.choose("bg")).toEqual(SAVED);
    expect(words.textsOf(shelf)).toEqual({ title: "Shelf на български" });
  });

  it("changes and saves nothing when a text does not come, and works the next time", async () => {
    const cells = new Map<string, string>();
    const { words } = await startOn(cells);
    const cause = new TypeError("Failed to fetch dynamically imported module");
    const bg = vi.fn(filesOf("Shelf").bg).mockRejectedValueOnce(cause);
    const shelf = { ...filesOf("Shelf"), bg };
    await words.load(shelf);

    const answer = await words.choose("bg");
    expect(answer).toEqual({ ok: false, error: { code: "WORDS_NOT_LOADED", cause } });
    expect(words.language()).toBe("en");
    expect(page.documentElement.lang).toBe("en");
    expect(cells.size).toBe(0);

    expect(await words.choose("bg")).toEqual(SAVED);
    expect(words.textsOf(shelf)).toEqual({ title: "Shelf на български" });
  });

  it.each(["arrive", "fail"] as const)(
    "lets the last of two choices win when the files of the first then %s",
    async (end) => {
      const cells = new Map<string, string>();
      const { words } = await startOn(cells);
      const bulgarian = holdFile("Рафт");
      const shelf = { ...filesOf("Shelf"), bg: bulgarian.load };
      await words.load(shelf);

      const first = words.choose("bg");
      expect(await words.choose("en")).toEqual(SAVED);
      bulgarian[end]();
      expect(await first).toEqual(SAVED); // a choice the reader has taken back is no failure to tell
      expect(words.language()).toBe("en");
      expect(JSON.parse(cells.get(KEY) ?? "")).toMatchObject({ language: "en" });
    },
  );

  it("does not tell of a choice that failed when the reader came back to the same language", async () => {
    const { words } = await startOn();
    const [early, late] = [holdFile("Too early"), holdFile("Рафт")];
    const bg = vi.fn(late.load).mockImplementationOnce(early.load);
    await words.load({ ...filesOf("Shelf"), bg });

    const first = words.choose("bg");
    await words.choose("en");
    const last = words.choose("bg");
    early.fail(new TypeError("Failed to fetch"));
    late.arrive();
    expect(await Promise.all([first, last])).toEqual([SAVED, SAVED]);
    expect(words.language()).toBe("bg");
  });

  it("keeps the later of two choices, also when the save of the first one ends last", async () => {
    const cells = cellsWith("klingon"); // damaged, so that saving first removes it
    const storage = createMemoryStorage({ cells });
    const { promise: held, resolve: goOn } = Promise.withResolvers<undefined>();
    const remove = vi.fn(storage.remove).mockImplementationOnce(async (...asked) => {
      await held;
      return storage.remove(...asked);
    });
    const { words } = await startWords(contextOver({ ...storage, remove }));

    const first = words.choose("bg");
    await words.choose("en");
    goOn(undefined);
    expect(await first).toEqual(SAVED);
    expect(JSON.parse(cells.get(KEY) ?? "")).toMatchObject({ language: "en" });
  });

  it("does not wait for the storage before the words change", async () => {
    const storage = { ...createMemoryStorage(), change: () => new Promise<never>(() => undefined) };
    const { words } = await startWords(contextOver(storage));
    const seen: AppLanguage[] = [];
    words.subscribe(() => seen.push(words.language()));
    void words.choose("bg");
    expect(seen).toEqual(["bg"]);
  });

  it("still changes the language when the choice cannot be saved, and says so", async () => {
    const storage = { ...createMemoryStorage(), change: () => Promise.resolve(BLOCKED) };
    const { words } = await startWords(contextOver(storage));
    expect(await words.choose("bg")).toBe(BLOCKED);
    expect(words.language()).toBe("bg");
  });

  it("saves also over a damaged record", async () => {
    const cells = cellsWith("klingon");
    const { words } = await startOn(cells);
    expect(await words.choose("bg")).toEqual(SAVED);
    expect((await startOn(cells)).words.language()).toBe("bg");
  });
});

describe("subscribe", () => {
  it("calls back until it is ended, and ends one of two equal functions at a time", async () => {
    const { words } = await startOn();
    const onChange = vi.fn();
    const endFirst = words.subscribe(onChange);
    const endSecond = words.subscribe(onChange);
    await words.choose("bg");
    expect(onChange).toHaveBeenCalledTimes(2);
    endFirst();
    await words.choose("en");
    expect(onChange).toHaveBeenCalledTimes(3);
    endSecond();
    await words.choose("bg");
    expect(onChange).toHaveBeenCalledTimes(3);
  });

  it("calls back when texts arrive, and not when they were here already", async () => {
    const { words } = await startOn();
    const shelf = filesOf("Shelf");
    const onChange = vi.fn();
    words.subscribe(onChange);
    await words.load(shelf);
    expect(onChange).toHaveBeenCalledOnce();
    await words.load(shelf);
    expect(onChange).toHaveBeenCalledOnce();
  });
});
