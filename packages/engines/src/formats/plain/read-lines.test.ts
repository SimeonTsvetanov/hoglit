import { describe, expect, it } from "vitest";
import { bodyOfText, contentsOf, openPlain } from "./test/open-plain.ts";

const LONG =
  "The sea was calm that morning and nobody on the shore had thought of the storm yet, so they sang.";
const wrapped = (text: string): string => text.replaceAll(/(.{40,60}) /g, "$1\n");

describe("the paragraphs of a plain text", () => {
  it("are its lines, when nobody has broken them", async () => {
    const text = `${LONG} ${LONG}\n${LONG} ${LONG}\nShort.`;
    expect((await bodyOfText(text)).match(/<p>/g)).toHaveLength(3);
  });

  it("stand between empty lines, when the lines are broken", async () => {
    const text = Array.from({ length: 5 }, () => wrapped(LONG)).join("\n\n");
    expect(await bodyOfText(text)).toBe(`<p>${LONG}</p>`.repeat(5));
  });

  it("begin where a line stands further in", async () => {
    const text = Array.from({ length: 5 }, () => `    ${wrapped(LONG)}`).join("\n");
    expect(await bodyOfText(text)).toBe(`<p>${LONG}</p>`.repeat(5));
  });

  it("keep the lines of a verse", async () => {
    const prose = Array.from({ length: 5 }, () => wrapped(LONG)).join("\n\n");
    expect(await bodyOfText(`${prose}\n\n  Row, row,\n  row your boat\n`)).toContain(
      '<p class="verses">Row, row,<br>row your boat</p>',
    );
  });
});

describe("a title in a plain text", () => {
  it.each([
    "CHAPTER I.",
    "Chapter 12: The storm",
    "Глава първа",
    "Първа глава",
    "XIV",
    "7.",
    "Епилог",
    "II. THE RED LEAGUE",
  ])("is told by its words: %s", async (title) => {
    expect(await contentsOf(`${title}\n\n${LONG}\n\n${title}\n\n${LONG}`)).toEqual([
      [title, 0, 0],
      [title, 0, 1],
    ]);
  });

  it.each(["Chapter and verse he knew them all,", "Part of the sea", "I", "Act now!"])(
    "is not every line that begins like one: %s",
    async (line) => {
      const found = await contentsOf(`${line} ${LONG}\n\n${LONG}`);
      expect(found).toEqual([]);
    },
  );

  it("has the name of the chapter under it", async () => {
    expect(await contentsOf(`Chapter 1\nThe sea\n\n${LONG}`)).toEqual([
      ["Chapter 1 The sea", 0, 0],
    ]);
  });

  it("lies under that of its part", async () => {
    const text = `PART ONE\n\nCHAPTER I\n\n${LONG}\n\nCHAPTER II\n\n${LONG}\n\nPART TWO\n\nCHAPTER I\n\n${LONG}`;
    expect(await contentsOf(text)).toEqual([
      ["PART ONE", 0, 0],
      ["CHAPTER I", 1, 0],
      ["CHAPTER II", 1, 0],
      ["PART TWO", 0, 1],
      ["CHAPTER I", 1, 1],
    ]);
  });

  it("is none in a list of contents", async () => {
    const list = "CHAPTER I\n\nCHAPTER II\n\nCHAPTER III";
    expect(await contentsOf(`${list}\n\nCHAPTER I\n\n${LONG}`)).toEqual([["CHAPTER I", 0, 1]]);
  });
});

it("takes the title and the author from the head of a text of Project Gutenberg", async () => {
  const head = "The Project Gutenberg eBook of The Sea\n\nTitle: The Sea\n\nAuthor: Mira Hill\n\n";
  expect(await openPlain(head + LONG)).toMatchObject({ title: "The Sea", authors: ["Mira Hill"] });
  expect(await openPlain(LONG)).toMatchObject({ title: "", authors: [] });
});
