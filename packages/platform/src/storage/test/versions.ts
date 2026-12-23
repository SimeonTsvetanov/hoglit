// What a body promises about records and fields that another version of the app wrote.
import { assertEqual, assertFails, valueOf } from "@app/core/contracts/kit";
import type { SavedCopy } from "../step.ts";
import { type StorageCheck, storageCheck } from "./bench.ts";
import { ALL_STEPS, FINISH_V1, FINISH_V2, FIRST_STEP, PLACE_V1, PLACE_V3 } from "./fixtures.ts";

/** What the app left behind when only step 1 existed. */
const COPY_OF_STEP_1: SavedCopy = {
  kitPlace: [{ id: "a", version: 1, chapter: 3, near: { before: "the sea" } }],
  kitFinish: [{ id: "f", version: 1, bookId: "b" }],
};

/** Fields that no step makes: a step that ran once too often would replace the title. */
const OWN_FIELDS = { part: 4, title: "The shore" };

/** Steps run when a record is read, and a field that the kind does not know is never lost. */
export const VERSION_CHECKS: readonly StorageCheck[] = [
  storageCheck(
    "reads the saved copy of step 1 when the app has later steps",
    async ({ open, restore }) => {
      await restore(COPY_OF_STEP_1);
      const storage = open(ALL_STEPS);
      const place = valueOf(await storage.read(PLACE_V3, "a"));
      const moved = { id: "a", version: 3, part: 3, title: "Part 3", near: { before: "the sea" } };
      assertEqual(place, moved, "The place");
      const { records } = valueOf(await storage.list(FINISH_V2));
      assertEqual(records, [{ id: "f", version: 2, bookId: "b", mode: "reading" }], "The facts");
    },
  ),
  storageCheck(
    "leaves a record and a fact as they are stored when it only reads them",
    async ({ open, restore }) => {
      await restore(COPY_OF_STEP_1);
      const today = open(ALL_STEPS);
      valueOf(await today.read(PLACE_V3, "a"));
      valueOf(await today.list(PLACE_V3));
      valueOf(await today.read(FINISH_V2, "f"));
      valueOf(await today.list(FINISH_V2));
      const olderApp = open(FIRST_STEP);
      const place = valueOf(await olderApp.read(PLACE_V1, "a"));
      assertEqual(place, COPY_OF_STEP_1["kitPlace"]?.[0], "The stored place");
      const fact = valueOf(await olderApp.read(FINISH_V1, "f"));
      assertEqual(fact, COPY_OF_STEP_1["kitFinish"]?.[0], "The stored fact");
    },
  ),
  storageCheck(
    "shows `next` an older record in its new form, and stores that form",
    async ({ open, restore }) => {
      await restore(COPY_OF_STEP_1);
      const seen: unknown[] = [];
      const written = await open(ALL_STEPS).change(PLACE_V3, "a", (before) => {
        seen.push(before?.title);
        return OWN_FIELDS;
      });
      valueOf(written);
      assertEqual(seen, ["Part 3"], "The title that `next` saw");
      const place = valueOf(await open(ALL_STEPS).read(PLACE_V3, "a"));
      assertEqual(place, { ...OWN_FIELDS, id: "a", version: 3 }, "The place");
      assertFails(await open(FIRST_STEP).read(PLACE_V1, "a"), "RECORD_NEWER");
    },
  ),
  storageCheck(
    "keeps fields it does not know, at two depths, through a step and a change",
    async ({ open, restore }) => {
      const near = { before: "the sea", after: "and" };
      await restore({
        kitPlace: [{ id: "a", version: 1, chapter: 3, near, colour: { of: "sea" } }],
      });
      const storage = open(ALL_STEPS);
      const written = await storage.change(PLACE_V3, "a", (before) => ({
        part: 4,
        title: "Part 4",
        near: { ...before?.near, before: "the shore" },
      }));
      valueOf(written);
      const expected = {
        ...{ id: "a", version: 3, part: 4, title: "Part 4" },
        near: { before: "the shore", after: "and" },
        colour: { of: "sea" },
      };
      assertEqual(valueOf(await storage.read(PLACE_V3, "a")), expected, "The place");
      const spread = await storage.change(PLACE_V3, "a", (before) => ({
        ...before,
        part: 4,
        title: "Part 4",
      }));
      valueOf(spread);
      assertEqual(valueOf(await storage.read(PLACE_V3, "a")), expected, "The place, spread");
    },
  ),
  storageCheck(
    "sets the id and version itself, and keeps an unknown field as stored, whatever `next` does",
    async ({ open, restore }) => {
      const stored = { version: 3, part: 3, title: "Part 3", colour: "blue" };
      const ids = ["a", "b"];
      await restore({ kitPlace: ids.map((id) => ({ ...stored, id })) });
      const storage = open(ALL_STEPS);
      const tooMuch = { ...OWN_FIELDS, id: "other", version: 9, colour: "red" };
      valueOf(await storage.change(PLACE_V3, "a", () => tooMuch));
      const written = await storage.change(PLACE_V3, "b", (before) => {
        if (before) Reflect.deleteProperty(before, "colour");
        return OWN_FIELDS;
      });
      valueOf(written);
      for (const id of ids) {
        const expected = { ...OWN_FIELDS, id, version: 3, colour: "blue" };
        assertEqual(valueOf(await storage.read(PLACE_V3, id)), expected, "The place");
      }
    },
  ),
];
