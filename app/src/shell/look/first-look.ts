// The small script of the look. It shows the right one before the browser paints anything, so that a reload in the evening never
// flashes in the colours of the day, and it stays to change it when evening or morning comes. app/build/first-look.ts makes a
// file of its own of this one and what it needs, and the page waits for it: it runs after the styles have come and before the
// first paint, long before the app itself. So the app needs no copy of the table of time zones, which is most of the file.
import { type Daylight, daylightAt, followDaylight, readMoment } from "../daylight/index.ts";
import { hearChoice, readCopy } from "./look-copy.ts";
import { DEFAULT_CHOICE, lookFor } from "./look-choice.ts";
import { showLook } from "./show-look.ts";

let choice = readCopy() ?? DEFAULT_CHOICE;

const showLookAt = (daylight: Daylight): void => {
  showLook(lookFor(choice, daylight));
};
const showLookNow = (): void => {
  showLookAt(daylightAt(readMoment()));
};

showLookNow(); // also in a window that nobody sees yet, which is not told of the daylight
hearChoice((next) => {
  choice = next;
  showLookNow();
});
followDaylight(showLookAt);
