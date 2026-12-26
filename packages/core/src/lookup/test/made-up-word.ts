// A looked-up word for tests, with what the test says of it.
import type { KeptWord } from "../index.ts";

/** Returns a word out of a made-up book, changed as the test wants. */
export const madeUpWord = (changes: Partial<KeptWord> = {}): KeptWord => ({
  id: "w1",
  version: 28,
  word: "burrow",
  sentence: "The burrow was deep.",
  bookId: "walden",
  editionId: "walden",
  place: {
    chapter: 0,
    charactersBefore: 4,
    countingRule: 1,
    around: { before: "The ", after: "burrow was deep." },
    progress: 0,
  },
  savedAt: 1,
  ...changes,
});
