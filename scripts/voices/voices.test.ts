// The files of our own voices: those that the app names, and the lists among them.
import { gzipSync } from "node:zlib";
import { RUNTIME_VERSION, VOICE_PACK } from "@app/engines/narrator";
import { readLists } from "@app/engines/narrator/lists";
import { expect, it } from "vitest";
import { readRuntimeVersion } from "./make-files.ts";
import { LIST_SOURCES, makeLists } from "./make-lists.ts";

it("the app names five files, and was made for the program among them", () => {
  expect(VOICE_PACK.map(({ name }) => name)).toEqual([
    "runtime",
    "lists",
    "stress",
    "text",
    "sound",
  ]);
  // When this fails, run `pnpm voices:write`: the program of one version does not work with the script of another.
  expect(RUNTIME_VERSION).toBe(readRuntimeVersion());
});

it("the narrator reads the lists that are made of the original ones", () => {
  const files: Readonly<Record<string, string>> = {
    "vocab.txt": "[PAD]\nмира\n##а",
    "acronyms_bg.tsv": "# a remark\nБНТ\tбе не тѐ\tthe source",
    "en_bg.tsv.gz": "house\tх+аус",
    "multi_stress.tsv": "дума\t0+1;1",
    "schwa_final.txt": "чета пека\n",
  };
  const readFile = (name: string): Buffer => {
    const content = files[name] ?? "";
    return name.endsWith(".gz") ? gzipSync(content) : Buffer.from(content);
  };
  const lists = readLists(makeLists(readFile));
  expect(LIST_SOURCES).toHaveLength(7);
  expect(lists.pieces.get("##а")).toBe(2);
  expect(lists.words.has("мира")).toBe(true);
  expect([...lists.capitals]).toEqual([["БНТ", "бе не тѐ"]]);
  expect(lists.english.get("house")).toBe("х+аус");
  expect(lists.severalStresses.get("дума")).toEqual([[0, 1], [1]]);
  expect([...lists.endsInSchwa]).toEqual(["чета", "пека"]);
});
