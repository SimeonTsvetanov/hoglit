import { describe, expect, it } from "vitest";
import type { ImportAnswer } from "../../shell/import/index.ts";
import { describeOutcome } from "./import-outcome.ts";

const added = (bookId: string): ImportAnswer => ({ name: "a.epub", outcome: "added", bookId });
const known: ImportAnswer = { name: "b.epub", outcome: "alreadyThere", bookId: "b" };
const refused: ImportAnswer = {
  name: "c.txt",
  outcome: "refused",
  error: { code: "STORAGE_BLOCKED" },
};

describe("what an import has to say", () => {
  it("is a short note when every file is a new book", () => {
    const outcome = describeOutcome({
      answers: [added("a"), added("d")],
      unanswered: 0,
      wasStopped: false,
    });
    expect(outcome).toMatchObject({ addedIds: ["a", "d"], open: [], isQuiet: true });
  });

  it("shows one by one what is no new book, the refused first", () => {
    const outcome = describeOutcome({
      answers: [added("a"), known, refused],
      unanswered: 0,
      wasStopped: false,
    });
    expect(outcome).toMatchObject({ addedIds: ["a"], open: [refused, known], isQuiet: false });
  });

  it("asks nothing about files that the reader has stopped, and tells of others without an answer", () => {
    const twoLost = { answers: [added("a")], unanswered: 2 };
    expect(describeOutcome({ ...twoLost, wasStopped: true })).toMatchObject({
      unanswered: 0,
      isQuiet: true,
    });
    expect(describeOutcome({ ...twoLost, wasStopped: false })).toMatchObject({
      unanswered: 2,
      isQuiet: false,
    });
  });
});
