// The kinds and storage steps that belong to the kit alone, so that it says the same whatever the app stores.
import { defineFact, defineRecord } from "@app/core/contracts";
import * as z from "zod/mini";
import type { StorageStep } from "../step.ts";

const near = z.optional(z.object({ before: z.string() }));

/**
 * A place in a book, as step 1 creates it. Two fields are there for what JSON does to them: a gap in `words` becomes
 * `null`, which the field does not allow, and `NaN` in `percent` becomes `null`, which it does.
 */
export const PLACE_V1 = defineRecord({
  name: "kitPlace",
  version: 1,
  fields: {
    chapter: z.number(),
    note: z.optional(z.string()),
    near,
    words: z.optional(z.array(z.optional(z.string()))),
    percent: z.optional(z.nullable(z.number())),
  },
});

/** The same place after step 3: `chapter` became `part`, and the part got a title. */
export const PLACE_V3 = defineRecord({
  name: "kitPlace",
  version: 3,
  fields: { part: z.number(), title: z.string(), near },
});

/**
 * How often a place was opened. Its name begins with the name of another kind, and that must confuse nobody. Its only
 * field is optional, so an object without any field passes its check.
 */
export const PLACE_COUNT = defineRecord({
  name: "kitPlaceCount",
  version: 1,
  fields: { count: z.optional(z.number()) },
});

/** The fact that a book was finished, as step 1 creates it. */
export const FINISH_V1 = defineFact({
  name: "kitFinish",
  version: 1,
  fields: { bookId: z.string() },
});

/** The same fact after step 2, which says how the book was finished. */
export const FINISH_V2 = defineFact({
  name: "kitFinish",
  version: 2,
  fields: { bookId: z.string(), mode: z.string() },
});

const createKinds: StorageStep = {
  number: 1,
  creates: { kitPlace: "latest", kitPlaceCount: "latest", kitFinish: "all" },
  changes: {},
};

const renameChapter: StorageStep = {
  number: 2,
  creates: {},
  changes: {
    kitPlace: ({ chapter }) => {
      if (typeof chapter !== "number") throw new Error("A place without a chapter has no part.");
      return { chapter: undefined, part: chapter };
    },
    kitFinish: () => ({ mode: "reading" }),
  },
};

const addTitle: StorageStep = {
  number: 3,
  creates: {},
  changes: { kitPlace: ({ part }) => ({ title: `Part ${String(part)}` }) },
};

/** The app as it was when only step 1 existed. */
export const FIRST_STEP: readonly StorageStep[] = [createKinds];

/** The app of today, two steps later. */
export const ALL_STEPS: readonly StorageStep[] = [createKinds, renameChapter, addTitle];
