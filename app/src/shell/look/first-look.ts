// Shows the right look before the browser paints anything, so that a reload in the evening never flashes in the colours of
// the day. app/build/first-look.ts makes a small script of this file and what it needs, and the page waits for it: it runs
// after the styles have come and before the first paint, long before the app itself.
import { daylightAt, readMoment } from "../daylight/index.ts";
import { DEFAULT_CHOICE, lookFor } from "./look-choice.ts";
import { showLook } from "./show-look.ts";

// TODO(W1-41): the choice of the reader, in the place of DEFAULT_CHOICE. It has to be known here at once, and IndexedDB
// answers only after the first paint: docs/DECISIONS.md, 2026-12-23, W1-26.
showLook(lookFor(DEFAULT_CHOICE, daylightAt(readMoment())));
