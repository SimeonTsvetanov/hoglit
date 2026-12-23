// The table on the page about all stored data that says from which fields each of the 24 numbers comes. What a session does
// not hold can never be counted later, so a row that names too little would hide that a field is missing.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { EVENTS } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { readRecordsPage, readTableBelow } from "./stored-records-page.ts";

const read = (path: string): string =>
  readFileSync(fileURLToPath(new URL(`../../docs/${path}`, import.meta.url)), "utf8");

const page = read("adr/001-what-a-reader-keeps.md");

/** One row for each number, with all that its second column names. */
const NUMBERS = readTableBelow(page, "The 24 numbers, and the fields each comes from").map(
  ([number = [], sources = []]) => ({ number: number[0] ?? "", sources }),
);

const WAY_TO_THE_BOOK = ["session.editionId", "edition.bookId"];
const FINISHED = ["fact.what", "fact.details"];
const PARTS_OF_ONE_SESSION = ["session.id", "session.continues"];

describe("the table of the numbers", () => {
  it("has the 24 numbers of ARCHITECTURE.md §5, in its order", () => {
    const [, list = ""] = /\*\*First set, all in wave 1:\*\*([^]*?)\n\n/.exec(
      read("ARCHITECTURE.md"),
    ) ?? [""];
    const names = [...list.matchAll(/`([^`]+)`/g)].map(([, name]) => name);
    expect(names).toHaveLength(24);
    expect(NUMBERS.map(({ number }) => number)).toEqual(names);
  });

  it.each(NUMBERS)("says where $number comes from, by fields that exist", ({ sources }) => {
    const existing = readRecordsPage(page).samples.flatMap(({ kind, fields }) =>
      ["id", ...fields.map(({ name }) => name)].map((field) => `${kind}.${field}`),
    );
    // A row may also name an event, which stands in `fact.what`, or the number whose rule it shares.
    const others = new Set([...Object.keys(EVENTS), ...NUMBERS.map(({ number }) => number)]);
    const cited = sources.filter((name) => !others.has(name));
    expect(cited).not.toEqual([]);
    expect(existing).toEqual(expect.arrayContaining(cited));
  });

  it.each([
    ["books.started", WAY_TO_THE_BOOK],
    // The fact goes with the reading history. Only the book then still knows that it was finished.
    ["books.abandoned", [...WAY_TO_THE_BOOK, ...FINISHED, "book.isFinished"]],
    ["book.timeSpent", WAY_TO_THE_BOOK],
    ["book.daysToFinish", [...WAY_TO_THE_BOOK, ...FINISHED]],
    ["sessions.count", PARTS_OF_ONE_SESSION],
    ["sessions.longest", PARTS_OF_ONE_SESSION],
    ["sessions.average", PARTS_OF_ONE_SESSION],
  ])("names for %s also the fields that lead from one record to another", (wanted, fields) => {
    const row = NUMBERS.find(({ number }) => number === wanted);
    expect(row?.sources).toEqual(expect.arrayContaining(fields));
  });
});
