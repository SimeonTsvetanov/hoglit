// The manifest of this module.
import { defineModule, type HeardEvents } from "@app/core/contracts";
import { RECORDED_EVENTS } from "@app/core/sessions";
import { keepFact } from "./keep-fact.ts";
import { recorderWords } from "./words.ts";

/** One listener for each recorded event. Made from the list, so that a new name there needs nothing here. */
const hears: HeardEvents = Object.fromEntries(
  RECORDED_EVENTS.map((what) => [what, () => Promise.resolve(keepFact(what))]),
);

/** Describes `shell.recorder`. */
export const shellRecorder = defineModule({
  id: "shell.recorder",
  wave: 1,
  what: "Writes every reading fact in the background, whether or not a screen shows it",
  needs: [
    "core.companion",
    "core.contracts",
    "core.library",
    "core.locator",
    "core.metrics",
    "core.sessions",
    "platform.storage",
    "shell.events",
    "shell.import",
  ],
  switchedOff: "never",
  emits: ["session.ended", "session.removed"],
  hears,
  words: recorderWords,
});
