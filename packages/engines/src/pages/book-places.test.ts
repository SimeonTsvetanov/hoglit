import { writeLocator } from "@app/core/locator";
import { describe, expect, it } from "vitest";
import { findOpening, writePlace } from "./book-places.ts";
import type { ReadyPiece } from "./prepare-chapter.ts";

/** Creates a piece whose sentences end with a full stop and a space. */
const createPiece = (text: string): ReadyPiece => ({
  text,
  findSentenceStart: (offset) => {
    const end = text.lastIndexOf(". ", offset - 1);
    return end === -1 ? 0 : end + 2;
  },
  fill: () => [],
  inks: [],
  language: "en",
});

const OLD = ["The sea is wide. ", "We go to the shore. There we sit."];
const TEXT = OLD.join("");

/** Finds a place that was written into the text of {@link OLD}, now that the chapter has other pieces. */
const findIn = (texts: readonly string[], offset: number): ReturnType<typeof findOpening> => {
  const pieces = texts.map(createPiece);
  return findOpening(writeLocator(TEXT, { chapter: 3, offset }), {
    get: () => Promise.resolve({ ok: true, value: pieces }),
  });
};

describe("a place in a book", () => {
  it.each([
    ["the first letter", 0, { piece: 0, from: 0 }],
    ["the last letter of a piece", OLD[0]?.length ?? 0, { piece: 1, from: 0 }],
    ["a letter inside a piece", TEXT.indexOf("There"), { piece: 1, from: 20 }],
  ])("is found in its piece: %s", async (_, offset, { piece, from }) => {
    const found = await findIn(OLD, offset);
    expect(found).toMatchObject({ ok: true, value: { at: { chapter: 3, piece }, from } });
  });

  it("is found with the sentence around it when that is asked for, unless it began far before", async () => {
    const text = `We sit. There we see the grey sea and ${"the hills behind it, ".repeat(20)}end.`;
    const findWith = (word: string): ReturnType<typeof findOpening> =>
      findOpening(
        writeLocator(text, { chapter: 0, offset: text.lastIndexOf(word) }),
        { get: () => Promise.resolve({ ok: true, value: [createPiece(text)] }) },
        "sentence",
      );
    expect(await findWith("grey")).toMatchObject({ value: { from: text.indexOf("There") } });
    expect(await findWith("end")).toMatchObject({ value: { from: text.indexOf("end.") } });
  });

  it("is found by its words when the chapter begins otherwise now", async () => {
    const found = await findIn(
      ["A new beginning, and a long one. ", ...OLD],
      TEXT.indexOf("There"),
    );
    expect(found).toMatchObject({ ok: true, value: { at: { piece: 2 }, from: 20 } });
  });

  it("becomes the beginning of a sentence when its words are gone", async () => {
    const text =
      "Nothing is as it was. Another writer has been here, and has told of the hills. End.";
    const found = await findIn([text], TEXT.indexOf("shore"));
    expect(found.ok && [0, 22, 79]).toContain(found.ok && found.value.from);
  });

  it("becomes the beginning of a word when its words are gone and the sentence began far before", async () => {
    const text = `${"hedgehog ".repeat(300)}end.`;
    const old = "Another text. ".repeat(100);
    for (const offset of [800, 803, 1_000, 1_301]) {
      const place = writeLocator(old, { chapter: 0, offset });
      const get = () => Promise.resolve({ ok: true, value: [createPiece(text)] } as const);
      const found = await findOpening(place, { get });
      const from = found.ok ? Number(found.value.from) : 0;
      expect(from).toBeGreaterThan(700);
      expect(text.slice(from)).toMatch(/^(?:hedgehog|end)/);
    }
  });

  it("stays the letter itself in a long sentence that has no spaces", async () => {
    const old = "Another text. ".repeat(100);
    const place = writeLocator(old, { chapter: 0, offset: 1_000 });
    const get = () =>
      Promise.resolve({ ok: true, value: [createPiece("海".repeat(3_000))] } as const);
    const found = await findOpening(place, { get });
    expect(found.ok && Number(found.value.from)).toBeGreaterThan(700);
  });

  it("is the last page when nothing stands behind it, and the first piece of a chapter without text", async () => {
    const behind = await findIn(["The sea is wide.", "  "], TEXT.length);
    const pictures = await findIn(["", ""], 5);
    expect([behind, pictures]).toMatchObject([
      { ok: true, value: { at: { piece: 1 }, from: "end" } },
      { ok: true, value: { at: { piece: 0 }, from: "start" } },
    ]);
  });

  it("fails as the book does", async () => {
    const failure = { ok: false, error: { code: "STORAGE_BLOCKED" } } as const;
    const get = (): Promise<typeof failure> => Promise.resolve(failure);
    expect(await findOpening(undefined, { get })).toEqual(failure);
  });

  it("counts in the chapter, whatever pieces it has", () => {
    const pieces = OLD.map(createPiece);
    const place = writePlace({ chapter: 3, pieces, piece: 1 }, 20);
    expect(place).toEqual(writeLocator(TEXT, { chapter: 3, offset: TEXT.indexOf("There") }));
  });
});
