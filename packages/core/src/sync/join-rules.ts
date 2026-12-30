// How two versions of what a reader has are joined, one rule for each kind. A backup and the profile on the server both follow
// them. The reason of each line: docs/adr/001-what-a-reader-keeps.md, "What a backup takes along".
//
// All rules keep one promise. What only one side has changed becomes as that side has it. What both have changed is joined, and
// nothing that was read or earned is lost.
import {
  COMPANION_NAME,
  DAILY_GOAL,
  EARLIER_GROWTH,
  EARLIER_GROWTH_ID,
  type EarlierGrowth,
  joinGrowth,
  NO_GROWTH,
  OPENED_FINDS,
  OUTFIT,
  ROOM_THING,
  type RoomThing,
} from "../companion/index.ts";
import type {
  Edition,
  FactKind,
  Locator,
  RecordKind,
  Session,
  Stored,
} from "../contracts/index.ts";
import { BOOK, EDITION } from "../library/index.ts";
import { REWARD } from "../rewards/index.ts";
import {
  BOOK_NUMBER,
  type Fact,
  FACT,
  type RecordedEvent,
  renameInFact,
  renameInSession,
  SESSION,
} from "../sessions/index.ts";
import type { JoinRule } from "./join-rule.ts";
import { BOOK_LIST_CHOICE } from "./records.ts";

/** What both sides may have changed: `both` is asked only then. */
const joined = <Fields>(
  kind: RecordKind<Fields>,
  both: (here: Fields, coming: Fields) => Fields,
): JoinRule<Fields> => ({
  kind,
  join: ({ here, coming, isChanged }) =>
    here === undefined || !isChanged(kind, here) ? coming : both(here, coming),
});

/** What the reader has chosen: the other side has it from their own hand too. */
const chosen = <Fields>(kind: RecordKind<Fields>): JoinRule<Fields> => ({
  kind,
  join: ({ coming }) => coming,
});

const facts = <Fields>(kind: FactKind<Fields>): JoinRule<Fields> => ({
  kind,
  join: ({ here, coming }) => (here === undefined ? coming : undefined),
});

/** The words around a place are words of the book. A session needs only how far along it was. */
const withoutWords = (place: Locator): Locator => ({ ...place, around: { before: "", after: "" } });

const SESSIONS: JoinRule<Session> = {
  ...facts(SESSION),
  renameBooks: renameInSession,
  strip: (session) => ({
    ...session,
    from: withoutWords(session.from),
    to: withoutWords(session.to),
  }),
};

/** What the facts of the profile carry. The other phones need no more: the days of the books and of the rewards. */
const DETAIL_OF_FACT: Partial<Record<string, string>> = {
  "book.added": "bookId",
  "book.removed": "bookId",
  "book.finished": "bookId",
  "reward.earned": "code",
} satisfies Partial<Record<RecordedEvent, string>>;

/** The privacy page names these facts one by one, so nothing else may go: neither another fact nor another detail. */
function isFactOfProfile({ what, details }: Fact): boolean {
  const detail = DETAIL_OF_FACT[what];
  const names = Object.keys(details);
  return detail !== undefined && names.length === 1 && typeof details[detail] === "string";
}

/** A book that is on one of the two shelves is on the shelf, and one that was finished stays so. */
const BOOKS = joined(BOOK, (here, coming) => ({
  ...here,
  isOnShelf: here.isOnShelf || coming.isOnShelf,
  isFinished: here.isFinished || coming.isFinished,
  finishedAt: here.finishedAt ?? coming.finishedAt,
  // A wish, a sentence and a book of paper that only one side knows are not lost.
  wish: here.wish ?? coming.wish,
  opinion: here.opinion ?? coming.opinion,
  paper: here.paper ?? coming.paper,
  // It comes back to the place that it had on the other shelf.
  addedAt: !here.isOnShelf && coming.isOnShelf ? coming.addedAt : here.addedAt,
}));

/** What was found out about an edition is filled in where it is missing. The app finds the cover and the contents in the file itself. */
const EDITIONS: JoinRule<Edition> = {
  kind: EDITION,
  join: ({ here, coming }) => ({
    ...(here ?? coming),
    cover: here?.cover ?? coming.cover,
    outline: here?.outline ?? coming.outline,
    recording: here?.recording ?? coming.recording,
  }),
  // The titles of chapters stand in two places: a recording has its own.
  strip: (edition) => ({ ...edition, cover: undefined, outline: undefined, recording: undefined }),
};

/**
 * The growth of deleted histories. A session that it stands for can come back from a device that did not know of the deletion, and
 * may not count twice, so every sum is joined with the sessions that are here by now.
 */
const GROWTH: JoinRule<EarlierGrowth> = {
  kind: EARLIER_GROWTH,
  join: ({ here, coming, list, isChanged }) => {
    // A sum of nothing comes in only to ask for the joining: `NOTHING_EARLIER`.
    const counts = coming.days === 0 || (here !== undefined && isChanged(EARLIER_GROWTH, here));
    const ours = counts ? here : undefined;
    const sessions = list(SESSION).records;
    const sum = joinGrowth({ here: ours ?? NO_GROWTH, coming, sessions });
    // Who never deleted anything needs no record that says so.
    return here === undefined && sum.days === 0 ? undefined : sum;
  },
};

/**
 * A sum of nothing. It goes in before the others whenever sessions come in: then a sum that is here is joined anew also when no
 * other one comes.
 */
export const NOTHING_EARLIER: Stored<EarlierGrowth> = {
  ...NO_GROWTH,
  id: EARLIER_GROWTH_ID,
  version: EARLIER_GROWTH.version,
};

/** Of two things in one place only one is seen, so the one that comes to a place which was taken here waits in the chest. */
const ROOM: JoinRule<RoomThing> = {
  kind: ROOM_THING,
  join: ({ coming, list, isChanged }) => {
    const isTaken = list(ROOM_THING).records.some(
      (thing) =>
        thing.id !== coming.id &&
        thing.place !== undefined &&
        thing.place === coming.place &&
        // Whatever is as both sides knew it, moves away with what is coming.
        isChanged(ROOM_THING, thing),
    );
    return isTaken ? {} : coming;
  },
};

/** Lets rules of different kinds stand in one list. */
function anyRule<Fields>(rule: JoinRule<Fields>): JoinRule<object> {
  return rule as unknown as JoinRule<object>; // because whoever takes a rule gives it only records of its own `kind`
}

/**
 * Every kind that belongs to the profile of a reader, in the order in which they come in: a rule that looks at another kind stands
 * behind it.
 *
 * What is about one device, such as its look, is not here; a backup has rules of its own for that. Places, highlights and notes
 * join the list with Pro (docs/DECISIONS.md, P12).
 */
export const JOIN_RULES: readonly JoinRule<object>[] = [
  anyRule(SESSIONS),
  anyRule({ ...facts(FACT), renameBooks: renameInFact, isOfProfile: isFactOfProfile }),
  anyRule(GROWTH),
  anyRule({ ...BOOKS, isBookList: true }),
  anyRule({ ...EDITIONS, isBookList: true }),
  anyRule({ ...facts(BOOK_NUMBER), isBookList: true }),
  anyRule(joined(REWARD, (here, coming) => ({ isSeen: here.isSeen || coming.isSeen }))),
  anyRule(joined(OPENED_FINDS, (here, coming) => ({ count: Math.max(here.count, coming.count) }))),
  anyRule(
    joined(OUTFIT, (here, coming) => ({ ...coming, seen: Math.max(here.seen, coming.seen) })),
  ),
  anyRule(ROOM),
  anyRule(chosen(COMPANION_NAME)),
  anyRule(chosen(DAILY_GOAL)),
  // A yes on one device never undoes the no of another.
  anyRule(joined(BOOK_LIST_CHOICE, (here, coming) => (here.isKept ? coming : here))),
];
