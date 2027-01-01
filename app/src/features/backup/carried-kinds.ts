// What of everything that the app stores goes into a backup, and what becomes of a record that is on the device already. The
// table that this file follows, and the reason of each line: docs/adr/001-what-a-reader-keeps.md, "What a backup takes along".
// app/test/backup.test.ts asks about every kind that the app can store.
//
// All rules keep one promise: nothing that is here is lost, and what the reader has chosen becomes as it was in the backup.
import { CABIN_COLOURS, EARLIER_GROWTH, REMINDER, VOYAGE } from "@app/core/companion";
import type { FactKind, RecordKind, Stored } from "@app/core/contracts";
import {
  EDITION,
  FILE,
  OWN_FONT,
  OWN_PAGE_COLOURS,
  OWN_SHELF,
  PLAYBACK_SPEED,
  READING_SETTINGS,
  READING_VOICE,
  RECORDING_SOUND,
  YEAR_GOAL,
} from "@app/core/library";
import { PLACE } from "@app/core/locator";
import { DICTIONARY, SAVED_WORD } from "@app/core/lookup";
import { NOTE } from "@app/core/notes";
import { BOOK_LIST_CHOICE, JOIN_RULES, type JoinRule, NOTHING_EARLIER } from "@app/core/sync";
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

/** What goes on while it is used, such as the place in a book: the later one. */
const latest = <Fields>(
  kind: RecordKind<Fields>,
  timeOf: (fields: Fields) => number,
): CarriedKind =>
  carry(kind, (here, coming) =>
    here !== undefined && timeOf(here) >= timeOf(coming) ? undefined : coming,
  );

/**
 * A kind that the profile on the server has too. Both follow one rule, which stands in `core.sync`. A backup never agreed on
 * anything with this device, so every record here counts as changed.
 */
const carryJoined = ({ kind, join }: JoinRule<object>): CarriedKind =>
  carry(kind, (here, coming, { list }, there) =>
    join({
      here,
      coming: kind.name === EDITION.name ? withCoverOnly(coming, there) : coming,
      list,
      isChanged: () => true,
    }),
  );

/** A cover whose picture is not there is no cover. */
function withCoverOnly(edition: Stored<object>, there: ReadonlySet<string>): Stored<object> {
  const checked = EDITION.check(edition);
  if (!checked.ok || checked.value.cover === undefined) return edition;
  return there.has(checked.value.cover.fingerprint)
    ? edition
    : Object.assign({ ...edition }, { cover: undefined });
}

/** A consent holds for the profile in which it was given, so no file brings one along. */
const JOINED_RULES = JOIN_RULES.filter(({ kind }) => kind.name !== BOOK_LIST_CHOICE.name);

const JOINED: readonly CarriedKind[] = JOINED_RULES.map((rule) => {
  const carried = carryJoined(rule);
  if (rule.kind.name !== EARLIER_GROWTH.name) return carried;
  // A backup from before a deletion brings the sessions back, so the sum is joined anew also when the backup has none.
  return {
    ...carried,
    bring: (records, there) => carried.bring([NOTHING_EARLIER, ...records], there),
  };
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
  ...JOINED,
  carry(FILE, (here, coming, _kept, there) =>
    here === undefined && there.has(coming.id) ? coming : undefined,
  ),
  latest(PLACE, ({ movedAt }) => movedAt),
  latest(NOTE, ({ changedAt }) => changedAt),
  carry(SAVED_WORD, (here, coming) => (here === undefined ? coming : undefined)),
  carry(DICTIONARY, (here, coming, _kept, there) =>
    here === undefined && there.has(coming.id) ? coming : undefined,
  ),
  carry(VOYAGE, (here, coming) => ({
    level: Math.max(here?.level ?? 1, coming.level),
    cabins: Math.max(here?.cabins ?? 0, coming.cabins),
  })),
  chosen(CABIN_COLOURS),
  chosen(READING_SETTINGS),
  chosen(PLAYBACK_SPEED),
  chosen(RECORDING_SOUND),
  chosen(READING_VOICE),
  chosen(OWN_PAGE_COLOURS),
  chosen(YEAR_GOAL),
  chosen(REMINDER),
  // Its name as in the backup, and the books of both.
  carry(OWN_SHELF, (here, coming) => ({
    ...coming,
    books: [...new Set([...coming.books, ...(here?.books ?? [])])],
  })),
  carryFonts,
  chosen(LOOK),
  chosen(LANGUAGE),
  chosen(SWAPPED_PAGES),
  chosen(PERSONAL_SWITCH),
  carry(HINT, (here, coming) => ({ isShown: coming.isShown || here?.isShown === true })),
  // Whoever has a backup knows the app. Without this line the first run would greet them again.
  carry(FIRST_RUN, (here, coming) => (here?.isDone === true ? undefined : coming)),
];
