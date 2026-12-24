// What the engine has to find in each sound sample: the characters of its chapters, and its contents, one entry on a line, as
// `chapter:characters before it`, title and page of the printed book. On 2026-12-24 the titles, their nesting and the places
// were compared with what a small Python script found in the files, the pages with the marks in the text, and the
// characters with what Chromium counts (tests/e2e/pages/epub).
import type { Outline } from "@app/core/contracts";
import type { SoundBookName } from "@app/samples";

/** An outline as a person can read and check it. */
interface SavedOutline {
  readonly characters: readonly number[];
  readonly contents: readonly string[];
}

const CHESTNUT_YARD: SavedOutline = {
  characters: [2411, 2397],
  contents: ["0:0 Гост под кестена", "1:0 Писмо от музея"],
};

/** The outline of each sample. */
export const SAVED_OUTLINES: Readonly<Record<SoundBookName, SavedOutline>> = {
  alice: {
    characters: [
      500, 11_546, 10_965, 9594, 13_880, 12_022, 13_878, 12_762, 13_713, 12_685, 11_443, 10_429,
      11_669,
    ],
    contents: [
      "0:0 Alice’s Adventures in Wonderland",
      "0:51 Contents",
      "1:0 CHAPTER I. Down the Rabbit-Hole",
      "2:0 CHAPTER II. The Pool of Tears",
      "3:0 CHAPTER III. A Caucus-Race and a Long Tale",
      "4:0 CHAPTER IV. The Rabbit Sends in a Little Bill",
      "5:0 CHAPTER V. Advice from a Caterpillar",
      "6:0 CHAPTER VI. Pig and Pepper",
      "7:0 CHAPTER VII. A Mad Tea-Party",
      "8:0 CHAPTER VIII. The Queen’s Croquet-Ground",
      "9:0 CHAPTER IX. The Mock Turtle’s Story",
      "10:0 CHAPTER X. The Lobster Quadrille",
      "11:0 CHAPTER XI. Who Stole the Tarts?",
      "12:0 CHAPTER XII. Alice’s Evidence",
    ],
  },
  magi: { characters: [0, 32, 11_210], contents: ["1:0 The Gift of the Magi"] },
  "childs-garden": {
    characters: [673, 552, 8504, 4679],
    contents: [
      "0:0 To Alison Cunningham · vii",
      "1:0 Bed in Summer · 3",
      "1:412 A Thought · 4",
      "2:0 The Child Alone · 55",
      "  2:17 The Unseen Playmate · 57",
      "  2:962 My Ship and I · 60",
      "  2:1746 My Kingdom · 62",
      "  2:2672 Picture-books in Winter · 64",
      "  2:3311 My Treasures · 66",
      "  2:4086 Block City · 68",
      "  2:5123 The Land of Story-books · 70",
      "  2:5950 Armies in the Fire · 72",
      "  2:6643 The Little Land · 74",
      "3:0 Envoys · 95",
      "  3:8 To Willie and Henrietta · 96",
      "  3:523 To my Mother · 99",
      "  3:674 To Auntie · 99",
      "  3:826 To Minnie · 100",
      "  3:2964 To my Name-child · 104",
      "  3:4137 To any Reader · 105",
    ],
  },
  "walden-economy": { characters: [140_371], contents: ["0:0 Economy"] },
  "chestnut-yard": CHESTNUT_YARD,
  "chestnut-yard-kepub": CHESTNUT_YARD, // the same book, so the same places
};

/** Writes an outline as the saved ones are written. */
export function describeOutline({ chapters, contents }: Outline): SavedOutline {
  return {
    characters: chapters.map(({ characters }) => characters),
    contents: contents.map(({ title, depth, chapter, charactersBefore, printedPage }) => {
      const page = printedPage === undefined ? "" : ` · ${printedPage}`;
      return `${"  ".repeat(depth)}${String(chapter)}:${String(charactersBefore)} ${title}${page}`;
    }),
  };
}
