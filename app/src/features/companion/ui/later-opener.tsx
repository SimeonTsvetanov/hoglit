// What opens and closes the books, fetched once the shelf stands there and nothing else is to be done.
import { lazy, type ReactNode, Suspense, useEffect, useState } from "react";
import { endStart, isStartOn } from "../../../shell/motion/index.ts";
import type { FlightsProps } from "../opening/book-flights.tsx";

/** So long after the shelf is there, or at once while the app still waits for the hedgehog to greet. A book that is opened sooner has the plain flight of its cover. */
const AFTER_MS = 600;

const loadFlights = () => import("../opening/book-flights.tsx");
const BookFlights = lazy(() =>
  loadFlights().then(
    (file) => ({ default: file.BookFlights }),
    // Without a connection and never fetched before: the covers fly by themselves, and the next start tries again.
    () => {
      endStart(); // there will be no greeting
      return { default: () => null };
    },
  ),
);

/** Lets the hedgehog open the books that are taken off the shelf, and put them back. */
export function LaterOpener(hedgehog: FlightsProps): ReactNode {
  const [isTime, setIsTime] = useState(isStartOn);
  useEffect(() => {
    const waiting = setTimeout(setIsTime, AFTER_MS, true);
    return () => {
      clearTimeout(waiting);
    };
  }, []);
  return <Suspense>{isTime && <BookFlights {...hedgehog} />}</Suspense>;
}
