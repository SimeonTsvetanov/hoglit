// The numbers under which books go to the server, tried through the doors of both modules.
import { describe, expect, it } from "vitest";
import type { Session, Stored } from "../contracts/index.ts";
import {
  bookNumberFrom,
  FACT,
  type Fact,
  isBookNumber,
  SESSION,
  withKnownBooks,
} from "../sessions/index.ts";
import { booksNamedIn, JOIN_RULES } from "./index.ts";

const FINGERPRINT = "c83f5bf7dc4df6373706c781ba6c566e88cb48d14a84fb7e5e802e7a5b0ea710";
const NUMBER = bookNumberFrom("3b2f7c1e-0f5a-4a57-9a39-0a9c1a2f6b11");

const AT = { day: "2026-12-26", timeZone: "Europe/Sofia", utcOffsetMinutes: 120 };
const PLACE = {
  chapter: 0,
  charactersBefore: 0,
  countingRule: 1,
  around: { before: "", after: "" },
  progress: 0,
};

const session = (editionId: string): Stored<Session> => ({
  ...AT,
  id: "s1",
  version: SESSION.version,
  editionId,
  mode: "read",
  startedAt: 1,
  endedAt: 2,
  activeSeconds: 1,
  idleSeconds: 0,
  from: PLACE,
  to: PLACE,
  words: 1,
  wordSeconds: 1,
  audioSeconds: 0,
  playbackSpeed: null,
  appVersion: "0.37",
});
const fact = (details: Fact["details"]): Stored<Fact> => ({
  ...AT,
  id: "f1",
  version: FACT.version,
  what: "book.finished",
  at: 1,
  details,
});

const ruleOf = (kindName: string) => {
  const rule = JOIN_RULES.find(({ kind }) => kind.name === kindName);
  if (rule === undefined) throw new Error(`No rule for "${kindName}".`);
  return rule;
};

describe("the number of a book", () => {
  it("is told apart from the fingerprint of a file", () => {
    expect(isBookNumber(NUMBER)).toBe(true);
    expect(isBookNumber(FINGERPRINT)).toBe(false);
    expect(isBookNumber(`${NUMBER}0`)).toBe(false);
  });

  it.each([
    [SESSION.name, session(FINGERPRINT)],
    [FACT.name, fact({ bookId: FINGERPRINT })],
  ])("takes the place of the fingerprint in a %s", (kindName, record) => {
    const { renameBooks } = ruleOf(kindName);
    const renamed = JSON.stringify(renameBooks?.(record, () => NUMBER));
    expect(renamed).toContain(NUMBER);
    expect(renamed).not.toContain(FINGERPRINT);
  });

  it("is not asked for where no book is named", () => {
    expect(booksNamedIn(ruleOf(FACT.name), fact({ name: "Бодли" }))).toEqual([]);
    expect(booksNamedIn(ruleOf(FACT.name), fact({ bookId: FINGERPRINT }))).toEqual([FINGERPRINT]);
  });
});

describe("reading that came from another device", () => {
  const records = { sessions: [session(NUMBER)], facts: [fact({ bookId: NUMBER })], today: "x" };

  it("belongs to the book as soon as this device knows the number", () => {
    const known = withKnownBooks(records, [{ id: NUMBER, version: 1, standsFor: FINGERPRINT }]);
    expect(known.sessions[0]?.editionId).toBe(FINGERPRINT);
    expect(known.facts[0]?.details).toEqual({ bookId: FINGERPRINT });
    expect(known.today).toBe("x");
  });

  it("keeps its number when nobody has told whose it is", () => {
    const other = bookNumberFrom("00000000-0000-4000-8000-000000000000");
    const known = withKnownBooks(records, [{ id: other, version: 1, standsFor: FINGERPRINT }]);
    expect(known.sessions).toEqual(records.sessions);
  });
});

it("knows which kinds make the list of books", () => {
  const list = JOIN_RULES.filter(({ isBookList }) => isBookList === true);
  expect(list.map(({ kind }) => kind.name)).toEqual(["book", "edition", "bookNumber"]);
});
