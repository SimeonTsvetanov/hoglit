// Says when the reader has just opened the app: at its start, and when they come back to it after a while. For a phone the second is no
// start, because it kept the app; for the reader it is one.

/** Who has been away for so long opens the app anew. */
const AWAY_MS = 30 * 60_000;

/** So long after its start the app was just opened. Who began in a book and comes to the shelf later is not greeted for that. */
const NEWS_MS = 15_000;

/** Whether the start of the app is still news. One start is told once, however often the shelf is drawn. */
let isNews = true;

/**
 * Calls back each time.
 *
 * @returns The function that ends it.
 */
export function whenOpened(act: () => void): () => void {
  let leftAt: number | undefined;
  const look = (): void => {
    if (document.visibilityState === "hidden") {
      leftAt = Date.now();
      return;
    }
    const isBack = leftAt !== undefined && Date.now() - leftAt >= AWAY_MS;
    leftAt = undefined;
    if (isBack) act();
  };
  document.addEventListener("visibilitychange", look);
  if (isNews) {
    isNews = false;
    if (performance.now() < NEWS_MS) act();
  }
  return () => {
    document.removeEventListener("visibilitychange", look);
  };
}
