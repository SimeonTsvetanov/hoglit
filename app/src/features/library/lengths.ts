// How long the books of the shelf still take this reader. Asked by the sheets alone: the shelf itself shows it nowhere.
import type { Edition, ModuleContext, Session } from "@app/core/contracts";
import { EDITION } from "@app/core/library";
import { PLACE, type Place } from "@app/core/locator";
import { learnSpeed, measureBook, measureLeft, secondsToRead, SESSION } from "@app/core/sessions";
import { storagePort } from "@app/platform/storage";
import { useEffect, useState } from "react";

/** The seconds that a book takes from the place of the reader to its end, by the id of the book. */
export type Lengths = ReadonlyMap<string, number>;

/** Calculates them for all books of which somebody has counted the text, and for all recordings. */
export function measureLengths(
  editions: readonly (Edition & { readonly id: string })[],
  places: readonly (Place & { readonly id: string })[],
  sessions: readonly Session[],
): Lengths {
  const placeOf = new Map(places.map((place) => [place.id, place.locator]));
  const speed = learnSpeed(sessions);
  const lengths = new Map<string, number>();
  for (const { id, bookId, recording, outline } of editions) {
    const place = placeOf.get(id);
    if (recording !== undefined) {
      lengths.set(bookId, Math.max(0, recording.seconds - (place?.secondsBefore ?? 0)));
    } else if (outline !== undefined && !lengths.has(bookId)) {
      const left = place && measureLeft(outline, place)?.book.words;
      const words = left ?? measureBook(outline).words;
      if (words > 0) lengths.set(bookId, secondsToRead(words, speed));
    }
  }
  return lengths;
}

/** Reads what they are calculated from. What the storage refuses is as if nobody had counted it. */
async function findLengths({ bodyOf }: ModuleContext): Promise<Lengths> {
  const storage = bodyOf(storagePort);
  const [editions, places, sessions] = await Promise.all([
    storage.list(EDITION),
    storage.list(PLACE),
    storage.list(SESSION),
  ]);
  if (!editions.ok) return new Map();
  return measureLengths(
    editions.value.records,
    places.ok ? places.value.records : [],
    sessions.ok ? sessions.value.records : [],
  );
}

/** Returns the lengths once they are calculated. */
export function useLengths(context: ModuleContext): Lengths | undefined {
  const [lengths, setLengths] = useState<Lengths>();
  useEffect(() => {
    let isOver = false;
    void findLengths(context).then((found) => {
      if (!isOver) setLengths(found);
    });
    return () => {
      isOver = true;
    };
  }, [context]);
  return lengths;
}
