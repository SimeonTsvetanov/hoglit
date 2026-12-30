// What becomes of a record when another device has a different one. The rules are tried through the door of the module, over a
// small shelf of records in memory.
import { describe, expect, it } from "vitest";
import { EARLIER_GROWTH, NO_GROWTH, OUTFIT, ROOM_THING } from "../companion/index.ts";
import { BOOK, EDITION } from "../library/index.ts";
import { SESSION } from "../sessions/index.ts";
import { REWARD } from "../rewards/index.ts";
import { BOOK_LIST_CHOICE, JOIN_RULES, type Meeting, NOTHING_EARLIER } from "./index.ts";

interface AnyRecord {
  readonly id: string;
  readonly version: number;
}

interface Given {
  readonly here?: object;
  readonly coming: object;
  /** What else is on the device, by the name of its kind. */
  readonly besides?: Readonly<Record<string, readonly object[]>>;
  /** Whether everything here was changed since both sides agreed. */
  readonly isChanged: boolean;
}

const asRecord = (fields: object): AnyRecord => ({ id: "x", version: 1, ...fields });

/** Lets two versions of a record meet, and returns what is stored then. */
function join(kindName: string, { here, coming, besides = {}, isChanged }: Given): unknown {
  const rule = JOIN_RULES.find(({ kind }) => kind.name === kindName);
  if (rule === undefined) throw new Error(`No rule for "${kindName}".`);
  const list = ((kind: { readonly name: string }) => ({
    records: (besides[kind.name] ?? []).map(asRecord),
  })) as Meeting<object>["list"]; // because the records of a test are not checked
  return rule.join({
    here: here && asRecord(here),
    coming: asRecord(coming),
    list,
    isChanged: () => isChanged,
  });
}

describe("a book", () => {
  const onShelf = { isOnShelf: true, isFinished: false, addedAt: 1 };
  const taken = { isOnShelf: false, isFinished: false, addedAt: 1 };

  it("that the other device has taken off its shelf goes here too", () => {
    expect(join(BOOK.name, { here: onShelf, coming: taken, isChanged: false })).toMatchObject(
      taken,
    );
  });

  it("stays when both have changed it and one has it on the shelf", () => {
    const finished = { ...taken, isFinished: true };
    expect(join(BOOK.name, { here: onShelf, coming: finished, isChanged: true })).toMatchObject({
      isOnShelf: true,
      isFinished: true,
    });
  });

  it("gets the wish and the opinion that only the other side knows, and keeps its own", () => {
    const [own, other] = [{ paws: 5 }, { paws: 2 }];
    const coming = { ...onShelf, wish: { since: 3, place: 0 }, opinion: other, finishedAt: 7 };
    expect(join(BOOK.name, { here: onShelf, coming, isChanged: true })).toMatchObject(coming);
    const here = { ...onShelf, opinion: own };
    expect(join(BOOK.name, { here, coming, isChanged: true })).toMatchObject({ opinion: own });
  });
});

describe("an edition", () => {
  it("leaves its cover and the titles of its chapters behind, and gets no loss from their absence", () => {
    const rule = JOIN_RULES.find(({ kind }) => kind.name === EDITION.name);
    const here = {
      title: "По жицата",
      cover: { fingerprint: "c" },
      outline: { chapters: [] },
      recording: { chapters: ["Глава 1"] },
    };
    const gone = JSON.parse(JSON.stringify(rule?.strip?.(asRecord(here)))) as object;
    expect(gone).toEqual(asRecord({ title: "По жицата" }));
    expect(join(EDITION.name, { here, coming: gone, isChanged: false })).toMatchObject(here);
  });
});

describe("a session", () => {
  it("leaves without a word of the book", () => {
    const place = { chapter: 1, progress: 0.5, around: { before: "It was", after: "a night" } };
    const rule = JOIN_RULES.find(({ kind }) => kind.name === SESSION.name);
    const sent = JSON.stringify(rule?.strip?.(asRecord({ from: place, to: place, words: 9 })));
    expect(sent).not.toMatch(/It was|a night/);
    expect(JSON.parse(sent)).toMatchObject({ words: 9, to: { chapter: 1, progress: 0.5 } });
  });
});

describe("the growth of a deleted history", () => {
  /** Half an hour, which is a day of growth. */
  const session = (id: string, day: string) => ({ id, day, activeSeconds: 1800 });
  const sessions = [session("s1", "2026-12-01"), session("s2", "2026-12-02")];
  const sum = { tenths: 40, days: 2, counted: ["s1", "s2"] };

  it("comes as the other device has it", () => {
    expect(
      join(EARLIER_GROWTH.name, { here: NO_GROWTH, coming: sum, isChanged: false }),
    ).toMatchObject(sum);
  });

  it("is not added to itself when both have deleted the same", () => {
    expect(join(EARLIER_GROWTH.name, { here: sum, coming: sum, isChanged: true })).toMatchObject(
      sum,
    );
  });

  it("gives back what a session tells again that has returned", () => {
    const joined = join(EARLIER_GROWTH.name, {
      here: sum,
      coming: NOTHING_EARLIER,
      besides: { [SESSION.name]: sessions },
      isChanged: false,
    });
    expect(joined).toMatchObject({ days: 0, counted: [] });
  });

  it("makes no record where nobody has deleted anything", () => {
    expect(
      join(EARLIER_GROWTH.name, { coming: NOTHING_EARLIER, isChanged: false }),
    ).toBeUndefined();
  });
});

describe("a thing in the room", () => {
  const lamp = { id: "lamp", place: "desk" };

  it("waits in the chest when something else was put there here", () => {
    const besides = { [ROOM_THING.name]: [{ id: "globe", place: "desk" }] };
    expect(join(ROOM_THING.name, { coming: lamp, besides, isChanged: true })).toEqual({});
  });

  it("changes places with another one that comes too", () => {
    const besides = { [ROOM_THING.name]: [{ id: "globe", place: "desk" }] };
    expect(join(ROOM_THING.name, { coming: lamp, besides, isChanged: false })).toMatchObject(lamp);
  });
});

describe("what was seen", () => {
  it.each([
    [REWARD.name, { isSeen: true }, { isSeen: false }, { isSeen: true }],
    [OUTFIT.name, { seen: 7, head: "hat" }, { seen: 3 }, { seen: 7 }],
  ])("stays seen: %s", (kind, here, coming, stays) => {
    expect(join(kind, { here, coming, isChanged: true })).toMatchObject(stays);
  });
});

describe("the consent to keep the list of books", () => {
  const [yes, no] = [
    { isKept: true, at: 2, text: 1 },
    { isKept: false, at: 1, text: 1 },
  ];

  it.each([
    ["a no here", no, yes],
    ["a no from another device", yes, no],
  ])("is gone after %s, also when the yes is later", (_, here, coming) => {
    expect(join(BOOK_LIST_CHOICE.name, { here, coming, isChanged: true })).toMatchObject(no);
  });

  it("comes along when only the other device has changed it", () => {
    expect(join(BOOK_LIST_CHOICE.name, { here: no, coming: yes, isChanged: false })).toMatchObject(
      yes,
    );
  });
});

it("asks every kind of its own only once", () => {
  const names = JOIN_RULES.map(({ kind }) => kind.name);
  expect(new Set(names).size).toBe(names.length);
});
