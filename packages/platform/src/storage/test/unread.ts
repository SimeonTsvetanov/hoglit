// What a body promises about records it cannot read: damaged ones, and those of a newer version of the app.
import { assertEqual, assertFails, valueOf } from "@app/core/contracts/kit";
import type { RecordList, StoragePort } from "../port.ts";
import type { SavedCopy } from "../step.ts";
import { type StorageCheck, storageCheck } from "./bench.ts";
import { ALL_STEPS, FINISH_V2, FIRST_STEP, PLACE_V1, PLACE_V3 } from "./fixtures.ts";

/** One record and one fact that read well, and some of every sort that do not. */
const MIXED_COPY: SavedCopy = {
  kitPlace: [
    { id: "good", version: 1, chapter: 3 },
    { id: "step throws", version: 1, chapter: "three" },
    { id: "wrong field", version: 3, part: "three", title: "Part 3" },
    { id: "newer", version: 4, part: 3, title: "Part 3" },
  ],
  kitFinish: [
    { id: "good", version: 1, bookId: "b" },
    { id: "wrong field", version: 1, bookId: 7 },
    { id: "newer", version: 9, bookId: "b" },
  ],
};

/** The failure that each unreadable place of {@link MIXED_COPY} has to give. */
const UNREAD_PLACES = [
  ["step throws", "RECORD_DAMAGED"],
  ["wrong field", "RECORD_DAMAGED"],
  ["newer", "RECORD_NEWER"],
] as const;

/** Writes the unread records of a list as text, in an order that no body has to promise. */
function toldAbout({ unread }: RecordList<unknown>): readonly string[] {
  return unread.map(({ id, error }) => `${id}: ${error.code}`).toSorted();
}

/** Tries to change a place that cannot be read, and returns the outcome and whether `next` was called. */
async function changeUnread(storage: StoragePort, id: string) {
  let isCalled = false;
  const outcome = await storage.change(PLACE_V3, id, () => {
    isCalled = true;
    return { part: 1, title: "Part 1" };
  });
  return { outcome, isCalled };
}

/** What cannot be read is kept, told to the reader and never written over. */
export const UNREAD_CHECKS: readonly StorageCheck[] = [
  storageCheck(
    "tells about a newer record, and reads it whole once the app has its step",
    async ({ open, restore }) => {
      const newer = { id: "a", version: 3, part: 3, title: "Part 3", colour: { of: "sea" } };
      await restore({ kitPlace: [newer] });
      const olderApp = open(FIRST_STEP);
      assertFails(await olderApp.read(PLACE_V1, "a"), "RECORD_NEWER");
      assertFails(await olderApp.change(PLACE_V1, "a", () => ({ chapter: 1 })), "RECORD_NEWER");
      const place = valueOf(await open(ALL_STEPS).read(PLACE_V3, "a"));
      assertEqual(place, newer, "The newer place");
    },
  ),
  storageCheck(
    "lists the good records beside damaged and newer ones, and names those",
    async ({ open, restore }) => {
      await restore(MIXED_COPY);
      const storage = open(ALL_STEPS);
      const places = valueOf(await storage.list(PLACE_V3));
      const goodPlace = { id: "good", version: 3, part: 3, title: "Part 3" };
      assertEqual(places.records, [goodPlace], "The places");
      const unreadPlaces = UNREAD_PLACES.map(([id, code]) => `${id}: ${code}`).toSorted();
      assertEqual(toldAbout(places), unreadPlaces, "The unread places");
      const facts = valueOf(await storage.list(FINISH_V2));
      const goodFact = { id: "good", version: 2, bookId: "b", mode: "reading" };
      assertEqual(facts.records, [goodFact], "The facts");
      const unreadFacts = ["newer: RECORD_NEWER", "wrong field: RECORD_DAMAGED"];
      assertEqual(toldAbout(facts), unreadFacts, "The unread facts");
    },
  ),
  storageCheck(
    "does not call `next` for a record it cannot read, and does not write over it",
    async ({ open, restore }) => {
      await restore(MIXED_COPY);
      const storage = open(ALL_STEPS);
      for (const [id, code] of UNREAD_PLACES) {
        const { outcome, isCalled } = await changeUnread(storage, id);
        assertFails(outcome, code);
        assertEqual(isCalled, false, "Whether `next` was called");
        assertFails(await storage.read(PLACE_V3, id), code);
      }
    },
  ),
  storageCheck(
    "removes a record that it cannot read, so that a new one can take its place",
    async ({ open, restore }) => {
      await restore(MIXED_COPY);
      const storage = open(ALL_STEPS);
      for (const id of ["step throws", "newer"]) {
        valueOf(await storage.remove(PLACE_V3, id));
        valueOf(await storage.change(PLACE_V3, id, () => ({ part: 1, title: "Part 1" })));
        assertEqual(valueOf(await storage.read(PLACE_V3, id))?.part, 1, "The new place");
      }
    },
  ),
];
