// What a car with Android Auto offers, and what happens when somebody chooses there. The app does it through the slot `app.car`.
import { createShelfSearch, BOOK, type Book, EDITION } from "@app/core/library";
import { PLACE } from "@app/core/locator";
import type { ModuleContext, Stored } from "@app/core/contracts";
import { openSound } from "@app/engines/player";
import { storagePort } from "@app/platform/storage";
import { type CarShelf, type FollowCar, openScreen } from "../../../shell/layers/index.ts";
import { followBooks } from "../hear-events.ts";
import { findOpenRecording, startListening } from "../now-listening.ts";
import { arrangeForCar, type CarBooks, shorten } from "./arrange-for-car.ts";
import { carWords } from "./car-words.ts";

/** Offers them now, and again when there are other books, another one is heard, or the phone is put away. */
export const followCar: FollowCar = ({ context, words, offer, sorry }) => {
  const report = (cause: unknown): void => {
    console.warn("The car was not served:", cause);
  };
  const tell = async (): Promise<void> => {
    const [books] = await Promise.all([readBooks(context), words.load(carWords)]);
    const texts = words.textsOf(carWords);
    if (books === undefined || texts === undefined) return; // what the car shows was true, and stays
    offer([
      { title: texts["car.started"], books: describe(books.started) },
      { title: texts["car.all"], books: describe(books.all) },
    ]);
  };
  const complain = async (key: "car.failed" | "car.notFound"): Promise<void> => {
    await words.load(carWords);
    sorry(words.textsOf(carWords)?.[key] ?? "");
  };
  const play = async (bookId: string): Promise<void> => {
    const started = await startListening(context, bookId);
    if (!started.ok) return complain("car.failed");
    const listening = findOpenRecording(bookId);
    if (listening === undefined) return; // another one was chosen meanwhile
    listening.play();
    openScreen("full.player", { bookId }); // whoever takes up the phone sees what they hear
  };
  const find = async (said: string): Promise<void> => {
    const books = await readBooks(context);
    const [first] = createShelfSearch(books?.all ?? [])(said);
    return first === undefined ? complain("car.notFound") : play(first.id);
  };
  const tellAnew = (): void => {
    tell().catch(report);
  };
  words.subscribe(tellAnew);
  followBooks(tellAnew);
  openSound.subscribe(tellAnew); // the one that is heard now stands on top
  document.addEventListener("visibilitychange", tellAnew);
  tellAnew();
  return {
    play: (bookId) => {
      play(bookId).catch(report);
    },
    find: (said) => {
      find(said).catch(report);
    },
  };
};

/** Reads the recordings, or returns `undefined` when the storage refuses. */
async function readBooks({ bodyOf }: ModuleContext): Promise<CarBooks | undefined> {
  const storage = bodyOf(storagePort);
  const [books, editions, places] = await Promise.all([
    storage.list(BOOK),
    storage.list(EDITION),
    storage.list(PLACE),
  ]);
  if (!books.ok || !editions.ok || !places.ok) return undefined;
  return arrangeForCar({
    books: books.value.records,
    editions: editions.value.records,
    places: places.value.records,
  });
}

const describe = (books: readonly Stored<Book>[]): CarShelf["books"] =>
  shorten(books).map(({ id, title, authors }) => ({ id, title, author: authors.join(", ") }));
