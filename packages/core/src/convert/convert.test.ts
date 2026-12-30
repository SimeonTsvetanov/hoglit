// The rules of a conversion: what a book can become, how large a picture may be, and the name of the new file.
import { expect, it } from "vitest";
import {
  fitInto,
  nameFile,
  PICTURE_RULES,
  SCREENS,
  targetsFor,
  isSoundTarget,
  nameChapter,
  soundTargetsFor,
} from "./index.ts";

it("offers a comic only what can hold pages, and a text everything else", () => {
  expect(targetsFor("pictures")).toEqual(["epub", "kepub", "cbz"]);
  expect(targetsFor("text")).toEqual(
    expect.arrayContaining(["epub", "kepub", "fb2", "docx", "txt"]),
  );
  expect(targetsFor("text")).not.toContain("cbz");
});

it("makes a picture smaller and never larger, and keeps its form", () => {
  const { box } = PICTURE_RULES.small;
  expect(fitInto({ width: 2400, height: 3200 }, box)).toEqual({ width: 528, height: 704 });
  expect(fitInto({ width: 40, height: 30 }, box)).toEqual({ width: 40, height: 30 });
  expect(fitInto({ width: 9000, height: 1 }, box)).toEqual({ width: 528, height: 1 });
});

it("has no box from which on the smallest readers show no cover", () => {
  for (const screen of SCREENS) {
    expect(PICTURE_RULES[screen].box.width).toBeLessThanOrEqual(2048);
    expect(PICTURE_RULES[screen].box.height).toBeLessThanOrEqual(3072);
  }
});

it("names a file after its title, its first author and the screen", () => {
  const book = { title: "Под игото", authors: ["Иван Вазов", "another"], mark: "Малък" };
  expect(nameFile(book, "epub")).toBe("Под игото - Иван Вазов (Малък).epub");
  expect(nameFile({ ...book, mark: undefined }, "kepub")).toBe("Под игото - Иван Вазов.kepub.epub");
});

it("writes a name that every system takes", () => {
  const name = nameFile({ title: '..\\a/b: "c"?\u202e', authors: [] }, "txt");
  expect(name).toBe("a b c.txt");
  expect(nameFile({ title: "???", authors: [] }, "md")).toBe("book.md");
  const long = nameFile({ title: "дума ".repeat(80), authors: ["Някой"] }, "epub");
  // A letter of Cyrillic has two bytes, and a name may have 255 of them.
  expect(long.length * 2).toBeLessThan(255);
  expect(long).toMatch(/дума\.epub$/);
});

it("offers for a recording only what loses none of its sound", () => {
  const nature = { packing: "mp3", isOneKind: true, pieces: 12 } as const;
  expect(soundTargetsFor(nature)).toEqual(["mp3", "mp3s"]);
  expect(soundTargetsFor({ ...nature, isOneKind: false })).toEqual(["mp3s"]);
  expect(soundTargetsFor({ ...nature, packing: "mp4", pieces: 1 })).toEqual(["m4b"]);
  expect(targetsFor("text").some(isSoundTarget)).toBe(false);
});

it("names the files of the chapters so that every player has them in their order", () => {
  const ending = ".mp3";
  expect(nameChapter("The Pond", { number: 7, count: 12, ending })).toBe("07 - The Pond.mp3");
  expect(nameChapter("Кой? Аз/Ти", { number: 7, count: 120, ending })).toBe("007 - Кой Аз Ти.mp3");
  expect(nameChapter("", { number: 1, count: 3, ending })).toBe("01.mp3");
});
