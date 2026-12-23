// Keeps somebody informed about the daylight while the page can be seen.
import type { Moment } from "@app/core/sessions";
import { type Daylight, daylightAt } from "./daylight-at.ts";
import { readMoment } from "./moment.ts";

/** A minute late is never seen. Asking this often also notices a journey, a corrected clock and a computer that slept. */
const ASK_EVERY_MS = 60_000;

/**
 * Tells the daylight at once, then every minute, and whenever the page comes back into view.
 *
 * While the page is hidden there is no timer, and nobody is told.
 *
 * @param onDaylight - Also called when nothing has changed.
 * @param now - Reads the clock. A test gives its own.
 * @returns The function that ends it.
 */
export function followDaylight(
  onDaylight: (daylight: Daylight) => void,
  now: () => Moment = readMoment,
): () => void {
  let timer: ReturnType<typeof setInterval> | undefined;
  const tell = (): void => {
    onDaylight(daylightAt(now()));
  };
  const followWhileSeen = (): void => {
    clearInterval(timer);
    if (document.visibilityState === "hidden") return;
    tell();
    timer = setInterval(tell, ASK_EVERY_MS);
  };
  document.addEventListener("visibilitychange", followWhileSeen);
  followWhileSeen();
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", followWhileSeen);
  };
}
