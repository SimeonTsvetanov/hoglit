// The dictionary that comes with the app: the file itself, by the way that a reader gets it.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { loadDictionaryReader } from "@app/engines/dictionary";
import { fileOfBlob } from "@app/platform/storage";
import { afterEach, expect, it, vi } from "vitest";
import { loadEnglish } from "../src/features/lookup/index.ts";

const { ENGLISH_BYTES, fetchEnglish, isEnglish } = await loadEnglish();
const FILE = join(import.meta.dirname, "../public/dictionaries/english.zip");

afterEach(() => {
  vi.unstubAllGlobals();
});

/** Answers every request with this. */
const answerWith = (answer: () => Response): void => {
  vi.stubGlobal("fetch", () => Promise.resolve(answer()));
};

it("comes in the size that the reader is told, under the name that we know it by, and explains words", async () => {
  const content = readFileSync(FILE);
  expect(content.length).toBe(ENGLISH_BYTES);
  answerWith(() => new Response(content));
  const parts: number[] = [];
  const file = await fetchEnglish((part) => parts.push(part));
  if (!file.ok) throw new Error("It did not come.");
  expect(parts.at(-1)).toBe(1);

  const { openDictionary, readDictionaries } = await loadDictionaryReader();
  const read = await readDictionaries([file.value]);
  if (!read.ok) throw new Error("It cannot be read.");
  const [english] = read.value;
  if (english === undefined) throw new Error("There is none in it.");
  expect(isEnglish(english)).toBe(true);
  const opened = await openDictionary(fileOfBlob(english.file), english);
  if (!opened.ok) throw new Error("It cannot be opened.");
  for (const word of ["rabbit", "the", "went", "zygote", "a"]) {
    const found = await opened.value.find([word]);
    expect(found.ok && found.value.length, word).toBeGreaterThan(0);
  }
}, 30_000);

it("says that it did not come", async () => {
  answerWith(() => new Response("", { status: 404 }));
  expect(await fetchEnglish(() => undefined)).toMatchObject({
    ok: false,
    error: { code: "DICTIONARY_NOT_LOADED" },
  });
});
