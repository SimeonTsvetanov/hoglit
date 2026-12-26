// Dictionaries of both forms, from the files that a reader gives to the meaning of a word.
import { formsToTry } from "@app/core/lookup";
import type { BookFile } from "@app/core/contracts";
import { type DictionaryForm, type DictionaryWord, makeStarDict, packZip } from "@app/samples";
import { describe, expect, it } from "vitest";
import { openDictionary, readDictionaries } from "./dictionary-reader.ts";
import type { NamedFile, OpenDictionary } from "./index.ts";
import { fileOf } from "./named-files.ts";

const WORDS: readonly DictionaryWord[] = [
  { word: "begin", text: "take the first step", others: ["began", "begun"] },
  { word: "rabbit", text: "a small animal\nwith long ears" },
  { word: "Polish", text: "of Poland" },
  { word: "polish", text: "make shiny" },
  { word: "таралеж", text: "малко животно с бодли" },
  // More than one piece of a packed text.
  ...Array.from({ length: 3000 }, (_, i) => ({
    word: `word${String(i)}`,
    text: `The meaning of word ${String(i)}. ${"x".repeat(i % 90)}`,
  })),
];

const FORM: DictionaryForm = { name: "Made up", types: "m" };

/** The files as a reader could give them. */
function madeUpStarDict(
  words: readonly DictionaryWord[],
  form: DictionaryForm,
): readonly NamedFile[] {
  return Array.from(makeStarDict(words, form), ([ending, bytes]) =>
    fileOf(`made-up${ending}`, new Blob([bytes])),
  );
}

async function open(files: readonly NamedFile[]): Promise<OpenDictionary> {
  const read = await readDictionaries(files);
  if (!read.ok) throw new Error(read.error.code, { cause: read.error.cause });
  const [first] = read.value;
  if (first === undefined) throw new Error("There is no dictionary.");
  const opened = await openDictionary(fileOf("kept", first.file), first);
  if (!opened.ok) throw new Error(opened.error.code, { cause: opened.error.cause });
  return opened.value;
}

async function look(dictionary: OpenDictionary, word: string, language = "en") {
  const found = await dictionary.find(formsToTry(word, language));
  if (!found.ok) throw new Error(found.error.code, { cause: found.error.cause });
  return found.value.map(({ headword, lines }) => [
    headword,
    lines.map((line) => line.map(({ text }) => text).join("")).join(" / "),
  ]);
}

describe.each([
  ["not packed", FORM],
  ["packed as a whole", { ...FORM, packing: "gzip" }],
  ["packed in pieces", { ...FORM, packing: "pieces" }],
] satisfies [string, DictionaryForm][])("a StarDict dictionary that is %s", (_packing, form) => {
  it("says what a word means, in any of its forms", async () => {
    const dictionary = await open(madeUpStarDict(WORDS, form));
    expect(await look(dictionary, "Rabbits")).toEqual([
      ["rabbit", "a small animal / with long ears"],
    ]);
    expect(await look(dictionary, "began")).toEqual([["begin", "take the first step"]]);
    expect(await look(dictionary, "таралежите", "bg")).toEqual([
      ["таралеж", "малко животно с бодли"],
    ]);
    expect(await look(dictionary, "word2999")).toEqual([
      ["word2999", `The meaning of word 2999. ${"x".repeat(2999 % 90)}`],
    ]);
    expect(await look(dictionary, "wonderland")).toEqual([]);
  });

  it("shows both of two words that differ only in a capital", async () => {
    const dictionary = await open(madeUpStarDict(WORDS, form));
    expect((await look(dictionary, "polish")).toSorted()).toEqual([
      ["Polish", "of Poland"],
      ["polish", "make shiny"],
    ]);
  });
});

describe("the files that a reader gives", () => {
  it("can be a dictionary of dictd", async () => {
    const list = "00-database-info\tA\tB\nrabbit\tA\tO\nsea\tO\tP\n";
    const texts = "a small animalthe salt water.";
    const files = [
      fileOf("folder/made-up.index", new Blob([list])),
      fileOf("folder/made-up.dict", new Blob([texts])),
    ];
    const dictionary = await open(files);
    expect(await look(dictionary, "rabbits")).toEqual([["rabbit", "a small animal"]]);
    expect(await look(dictionary, "sea")).toEqual([["sea", "the salt water."]]);
  });

  it("can lie in a ZIP, in a folder and beside other files", async () => {
    const parts = Array.from(
      makeStarDict(WORDS, { ...FORM, packing: "pieces" }),
      ([ending, bytes]) => [`dictionary/made-up${ending}`, bytes] as const,
    );
    const zip = packZip(new Map([["dictionary/read me.txt", new Uint8Array(3)], ...parts]));
    const dictionary = await open([fileOf("made-up.zip", new Blob([zip]))]);
    expect(await look(dictionary, "begun")).toEqual([["begin", "take the first step"]]);
  });

  it("know the name and the number of the words", async () => {
    const read = await readDictionaries(madeUpStarDict(WORDS.slice(0, 5), FORM));
    expect(read).toMatchObject({ ok: true, value: [{ name: "Made up", wordCount: 7 }] });
  });

  it("can be several dictionaries at once", async () => {
    const second = madeUpStarDict(WORDS.slice(0, 1), { ...FORM, name: "Second" }).map((file) => ({
      ...file,
      name: file.name.replace("made-up", "second"),
    }));
    const read = await readDictionaries([...madeUpStarDict(WORDS.slice(0, 1), FORM), ...second]);
    expect(read.ok && read.value.map(({ name }) => name).toSorted()).toEqual(["Made up", "Second"]);
  });

  it.each([
    ["a text", [fileOf("letter.txt", new Blob(["Dear Alice"]))]],
    [
      "a dictionary without its texts",
      madeUpStarDict(WORDS, FORM).filter(({ name }) => !name.endsWith(".dict")),
    ],
    [
      "a list that is cut",
      madeUpStarDict(WORDS, FORM).map((file) =>
        file.name.endsWith(".idx") ? fileOf(file.name, new Blob(["rabbit\0ab"])) : file,
      ),
    ],
    ["an empty file", [fileOf("empty.ifo", new Blob([]))]],
    ["a broken ZIP", [fileOf("broken.zip", new Blob(["PK\u0003\u0004 nothing"]))]],
  ])("are refused by their names when they are %s", async (_what, files) => {
    expect(await readDictionaries(files)).toMatchObject({
      ok: false,
      error: { code: "DICTIONARY_NOT_TAKEN", values: { names: files.map(({ name }) => name) } },
    });
  });

  it("keep the failure of a file that cannot be read", async () => {
    const gone = { name: "gone.ifo", size: 5, read: () => FILE_GONE };
    expect(await readDictionaries([gone])).toMatchObject({ error: { code: "FILE_NOT_READ" } });
  });
});

const FILE_GONE = Promise.resolve({ ok: false, error: { code: "FILE_NOT_READ" } } as const);

describe("a dictionary on the device", () => {
  it("says so when its file is broken", async () => {
    const broken: BookFile = fileOf("kept", new Blob(["nothing"]));
    const opened = await openDictionary(broken, { indexBytes: 4, form: "m.pieces" });
    expect(opened).toMatchObject({ ok: false, error: { code: "DICTIONARY_DAMAGED" } });
  });
});
