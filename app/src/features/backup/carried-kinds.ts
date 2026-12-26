// What of everything that the app stores goes into a backup, and what becomes of a record that is on the device already. The
// table that this file follows, and the reason of each line: docs/adr/001-what-a-reader-keeps.md, "What a backup takes along".
// app/test/backup.test.ts asks about every kind that the app can store.
//
// All rules keep one promise: nothing that is here is lost, and what the reader has chosen becomes as it was in the backup.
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
} from "@app/core/companion";
import type { Edition, FactKind, RecordKind } from "@app/core/contracts";
import {
  BOOK,
  EDITION,
  FILE,
  OWN_FONT,
  OWN_PAGE_COLOURS,
  PLAYBACK_SPEED,
  READING_SETTINGS,
  READING_VOICE,
} from "@app/core/library";
import { PLACE } from "@app/core/locator";
import { DICTIONARY, SAVED_WORD } from "@app/core/lookup";
import { NOTE } from "@app/core/notes";
import { REWARD } from "@app/core/rewards";
import { FACT, SESSION } from "@app/core/sessions";
import { type IncomingRecords, incoming } from "@app/platform/storage";
import { FIRST_RUN, HINT } from "../../shell/layers/index.ts";
import { LOOK } from "../../shell/look/index.ts";
import { SWAPPED_PAGES } from "../../shell/panes/index.ts";
import { PERSONAL_SWITCH } from "../../shell/registry/index.ts";
import { LANGUAGE } from "../../shell/words/index.ts";

/** One kind that goes into a backup. */
interface CarriedKind {
  readonly kind: RecordKind<unknown> | FactKind<unknown>;
  /**
   * Says what becomes of its records when they come in.
   *
   * @param records - As they stand in the backup.
   * @param there - The fingerprints of all files that are on the device. A record that names another one would name nothing.
   */
  readonly bring: (
    records: readonly unknown[],
    there: ReadonlySet<string>,
  ) => IncomingRecords<object>;
}

/** What `choose` of the storage gets, with the files besides. */
type Choose<Fields> = (
  ...given: [...Parameters<IncomingRecords<Fields>["choose"]>, there: ReadonlySet<string>]
) => Fields | undefined;

const carry = <Fields>(
  kind: RecordKind<Fields> | FactKind<Fields>,
  choose: Choose<Fields>,
): CarriedKind => ({
  kind,
  bring: (records, there) =>
    incoming({ kind, records, choose: (here, coming, kept) => choose(here, coming, kept, there) }),
});

/** What the reader has chosen, such as the look: whoever restores wants the own choices back. */
const chosen = <Fields>(kind: RecordKind<Fields>): CarriedKind =>
  carry(kind, (_, coming) => coming);

/** What never changes under its id. */
const lasting = <Fields>(kind: RecordKind<Fields> | FactKind<Fields>): CarriedKind =>
  carry(kind, (here, coming) => (here === undefined ? coming : undefined));

/** What goes on while it is used, such as the place in a book: the later one. */
const latest = <Fields>(
  kind: RecordKind<Fields>,
  timeOf: (fields: Fields) => number,
): CarriedKind =>
  carry(kind, (here, coming) =>
    here !== undefined && timeOf(here) >= timeOf(coming) ? undefined : coming,
  );

/** A book that is on one of the two shelves is on the shelf, and one that was finished stays so. */
const carryBooks = carry(BOOK, (here, coming) => {
  if (here === undefined) return coming;
  return {
    ...here,
    isOnShelf: here.isOnShelf || coming.isOnShelf,
    isFinished: here.isFinished || coming.isFinished,
    // It comes back to the place that it had on the shelf of the backup.
    addedAt: !here.isOnShelf && coming.isOnShelf ? coming.addedAt : here.addedAt,
  };
});

/** What was found out about an edition, such as its cover, is filled in where it is missing. */
const carryEditions = carry(EDITION, (here, coming, _kept, there): Edition => {
  const hasCover = coming.cover !== undefined && there.has(coming.cover.fingerprint);
  const whole: Edition = { ...coming, cover: hasCover ? coming.cover : undefined };
  if (here === undefined) return whole;
  return {
    ...here,
    cover: here.cover ?? whole.cover,
    outline: here.outline ?? whole.outline,
    recording: here.recording ?? whole.recording,
  };
});

/**
 * The growth of deleted histories. A backup from before the deletion brings the sessions back, and they may not count twice.
 * So it is joined anew also when the backup has none: with nothing.
 */
const carryGrowth: CarriedKind = {
  ...carry(EARLIER_GROWTH, () => undefined),
  bring: (records) => {
    const nothing = { ...NO_GROWTH, id: EARLIER_GROWTH_ID, version: EARLIER_GROWTH.version };
    return incoming<EarlierGrowth>({
      kind: EARLIER_GROWTH,
      records: [nothing, ...records],
      choose: (here, coming, { list }) => {
        const sessions = list(SESSION).records;
        const joined = joinGrowth({ here: here ?? NO_GROWTH, coming, sessions });
        // Who never deleted anything needs no record that says so.
        return here === undefined && joined.days === 0 ? undefined : joined;
      },
    });
  },
};

/** Of two things in one place only one is seen, so the one that comes to a taken place waits in the chest. */
const carryRoom = carry(ROOM_THING, (_, coming, { list }) => {
  const isTaken = list(ROOM_THING).records.some(
    ({ id, place }) => id !== coming.id && place !== undefined && place === coming.place,
  );
  return isTaken ? {} : coming;
});

/** A font keeps every file that either of the two has, as long as its bytes are there. */
const carryFonts = carry(OWN_FONT, (here, coming, _kept, there) => {
  const known = new Set(here?.files.map(({ fingerprint }) => fingerprint));
  const added = coming.files.filter(
    ({ fingerprint }) => there.has(fingerprint) && !known.has(fingerprint),
  );
  if (added.length === 0) return undefined;
  return {
    ...(here ?? coming),
    files: [...(here?.files ?? []), ...added],
    hasCyrillic: coming.hasCyrillic || here?.hasCyrillic === true,
  };
});

/**
 * Every kind that goes into a backup, in the order in which they come in: a rule that looks at another kind stands behind it.
 */
export const CARRIED_KINDS: readonly CarriedKind[] = [
  lasting(SESSION),
  lasting(FACT),
  carryGrowth,
  carryBooks,
  carryEditions,
  carry(FILE, (here, coming, _kept, there) =>
    here === undefined && there.has(coming.id) ? coming : undefined,
  ),
  latest(PLACE, ({ movedAt }) => movedAt),
  latest(NOTE, ({ changedAt }) => changedAt),
  lasting(SAVED_WORD),
  carry(DICTIONARY, (here, coming, _kept, there) =>
    here === undefined && there.has(coming.id) ? coming : undefined,
  ),
  carry(REWARD, (here, coming) => ({ isSeen: coming.isSeen || here?.isSeen === true })),
  carry(OPENED_FINDS, (here, coming) => ({ count: Math.max(coming.count, here?.count ?? 0) })),
  carry(OUTFIT, (here, coming) => ({ ...coming, seen: Math.max(coming.seen, here?.seen ?? 0) })),
  carryRoom,
  chosen(COMPANION_NAME),
  chosen(DAILY_GOAL),
  chosen(READING_SETTINGS),
  chosen(PLAYBACK_SPEED),
  chosen(READING_VOICE),
  chosen(OWN_PAGE_COLOURS),
  carryFonts,
  chosen(LOOK),
  chosen(LANGUAGE),
  chosen(SWAPPED_PAGES),
  chosen(PERSONAL_SWITCH),
  carry(HINT, (here, coming) => ({ isShown: coming.isShown || here?.isShown === true })),
  // Whoever has a backup knows the app. Without this line the first run would greet them again.
  carry(FIRST_RUN, (here, coming) => (here?.isDone === true ? undefined : coming)),
];
