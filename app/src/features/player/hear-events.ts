// What the player does when it hears of a book. The manifest names each listener under `hears`.
import type { ListenerOf } from "@app/core/contracts";
import { silenceBook } from "./now-listening.ts";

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

/** Ends the sound of a book that has left the shelf, and takes it off the list of the car. */
export const takeBookAway: ListenerOf<"book.removed"> = (event) => {
  silenceBook(event);
  tellFollowers();
};
