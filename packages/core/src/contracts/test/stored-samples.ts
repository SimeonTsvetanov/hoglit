// One good value of each stored form, to be made wrong in one field, and the bare kinds that check them. The real kinds
// belong to core.locator, core.library and core.sessions. Complete examples of all records: docs/adr/001-what-a-reader-keeps.md.
import {
  defineFact,
  defineRecord,
  EDITION_FIELDS,
  type Edition,
  type FactKind,
  type Locator,
  locatorField,
  type RecordKind,
  type Session,
  SESSION_FIELDS,
} from "@app/core/contracts";

/** A record that holds nothing but a place. */
export const PLACE: RecordKind<{ readonly locator: Locator }> = defineRecord({
  name: "place",
  version: 1,
  fields: { locator: locatorField("locator") },
});

/** An edition as a record. */
export const EDITION: RecordKind<Edition> = defineRecord({
  name: "edition",
  version: 1,
  fields: EDITION_FIELDS,
});

/** A closed session, a fact. The open one has the same fields. */
export const SESSION: FactKind<Session> = defineFact({
  name: "session",
  version: 1,
  fields: SESSION_FIELDS,
});

const LOCATOR: Locator = {
  chapter: 3,
  charactersBefore: 1204,
  countingRule: 1,
  around: { before: "in another moment ", after: "down went Alice" },
  progress: 0.1,
};

/** A good {@link PLACE}. */
export const GOOD_PLACE = { id: "e1", version: 1, locator: LOCATOR };

/** A good {@link EDITION}, with every optional field. */
export const GOOD_EDITION = {
  id: "e1",
  version: 1,
  bookId: "b1",
  medium: "text",
  format: "epub",
  cover: { fingerprint: "c1", mediaType: "image/svg+xml" },
  outline: {
    countingRule: 1,
    chapters: [{ characters: 12_040, words: 2_130 }],
    contents: [{ title: "I", depth: 0, chapter: 0, charactersBefore: 0, printedPage: "xii" }],
  },
};

/** A good {@link SESSION}, with every optional field. */
export const GOOD_SESSION = {
  id: "s2",
  version: 1,
  editionId: "e1",
  mode: "read",
  startedAt: 1_766_484_000_000,
  endedAt: 1_766_485_260_000,
  day: "2025-12-23",
  timeZone: "Europe/Sofia",
  utcOffsetMinutes: 120,
  activeSeconds: 1_200,
  idleSeconds: 60,
  from: LOCATOR,
  to: { ...LOCATOR, charactersBefore: 9_731, progress: 0.8 },
  words: 1_510,
  wordSeconds: 1_080,
  audioSeconds: 0,
  playbackSpeed: null,
  appVersion: "0.1.0",
  continues: "s1",
};
