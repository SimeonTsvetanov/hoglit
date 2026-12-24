// Notes, highlights and bookmarks.
import { defineMetric } from "../metric.ts";

/** How many were made. 0 until wave 3, which brings the first note and sends the event behind this fact. */
export const notesMade = defineMetric({
  id: "notes.made",
  unit: "notes",
  calculate: ({ facts }) =>
    facts.filter(({ what, details }) => what === "note.changed" && details["change"] === "added")
      .length,
});
