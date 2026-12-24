// The small script of the look. It shows the right one before the browser paints anything, so that a reload in the evening never
// flashes in the colours of the day, and it stays to change it when evening or morning comes. app/build/first-look.ts makes a
// file of its own of this one and what it needs, and the page waits for it: it runs after the styles have come and before the
// first paint, long before the app itself. So the app needs no copy of the table of time zones, which is most of the file.
import { type Daylight, daylightAt, followDaylight, readMoment } from "../daylight/index.ts";
import { DEFAULT_CHOICE, lookFor } from "./look-choice.ts";
import { showLook } from "./show-look.ts";

// TODO(W1-41): the choice of the reader, in the place of DEFAULT_CHOICE. It has to be known here at once, and IndexedDB
// answers only after the first paint: docs/DECISIONS.md, 2026-12-23, W1-26.
const showLookAt = (daylight: Daylight): void => {
  showLook(lookFor(DEFAULT_CHOICE, daylight));
};

showLookAt(daylightAt(readMoment())); // also in a window that nobody sees yet, which is not told of the daylight
followDaylight(showLookAt);
