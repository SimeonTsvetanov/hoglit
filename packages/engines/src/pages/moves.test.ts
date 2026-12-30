import { describe, expect, it } from "vitest";
import type { Opening } from "./book-places.ts";
import { createMoves, type PieceViewer } from "./moves.ts";
import type { NearChapters } from "./near-chapters.ts";
import type { ReadyPiece } from "./prepare-chapter.ts";

const pieceOf = (text: string): ReadyPiece => ({
  text,
  findSentenceStart: () => 0,
  fill: () => [],
  inks: [],
  language: "en",
});
/** Two chapters of one page each. The second one is shorter than the place in the first. */
const CHAPTERS = [[pieceOf("The sea is wide and blue.")], [pieceOf("End.")]];
const LAST_LETTER = 20;

const chapters: NearChapters = {
  get: (chapter) => Promise.resolve({ ok: true, value: CHAPTERS[chapter] ?? [] }),
  count: CHAPTERS.length,
  keepAround: () => undefined,
  readAhead: () => undefined,
};

/** Shows a piece only when it is told to: until then it stands at the new piece with the letter of the old one. */
function createSlowViewer(first: Opening): PieceViewer & { readonly arrive: () => void } {
  let { at } = first;
  let letter = LAST_LETTER;
  const { promise, resolve } = Promise.withResolvers<undefined>();
  return {
    show: async (opening) => {
      ({ at } = opening);
      await promise;
      letter = 0;
    },
    turn: () => Promise.resolve({ ok: true, value: false }),
    wear: () => Promise.resolve(),
    where: () => ({ at, letter, isEnd: at.chapter === CHAPTERS.length - 1 }),
    close: () => undefined,
    arrive: () => {
      resolve(undefined);
    },
  };
}

describe("a move into another chapter", () => {
  it("tells the old place until the new piece stands on the pages", async () => {
    const first: Opening = {
      at: { chapter: 0, pieces: CHAPTERS[0] ?? [], piece: 0 },
      from: LAST_LETTER,
    };
    const viewer = createSlowViewer(first);
    const { shown, turn } = createMoves(viewer, chapters, first);
    const old = shown();
    const turned = turn("forward");
    while (viewer.where()?.at.chapter === 0) await Promise.resolve();

    expect(shown()).toEqual(old);
    viewer.arrive();
    expect(await turned).toMatchObject({ ok: true, value: { isEnd: true } });
    expect(shown().place).toMatchObject({ chapter: 1, charactersBefore: 0 });
  });
});
