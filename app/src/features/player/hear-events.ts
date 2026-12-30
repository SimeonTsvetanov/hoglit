// What the player does when it hears of a book. The manifest names each listener under `hears`. Every reader has this file, also who
// never listens and has no connection: so it brings nothing of the player along.
import type { ListenerOf } from "@app/core/contracts";

/** What wants to know that there are other books: a car, in the Android app. */
const followers = new Set<() => void>();

/** Calls this whenever a book has come or gone, until the app ends. */
export function followBooks(tell: () => void): void {
  followers.add(tell);
}

const tellFollowers = (): void => {
  for (const tell of followers) tell();
};

/** Offers a new book in the car. */
export const offerNewBook: ListenerOf<"book.added"> = () => {
  tellFollowers();
};

/**
 * Ends the sound of a book that has left the shelf, and takes it off the list of the car. What cannot be loaded now has not been
 * loaded before either, so nothing sounds then.
 */
export const takeBookAway: ListenerOf<"book.removed"> = async (event) => {
  const player = await import("./now-listening.ts").catch(() => undefined);
  player?.silenceBook(event);
  tellFollowers();
};
