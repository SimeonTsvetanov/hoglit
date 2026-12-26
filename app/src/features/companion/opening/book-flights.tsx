// What the hedgehog does with the books of the shelf: it opens each that is taken off it, and puts each back that is closed.
import type { Mood } from "@app/core/companion";
import type { ReactNode } from "react";
import type { FigureProps } from "../bringing/figure.tsx";
import { BookCloser } from "./book-closer.tsx";
import { BookOpener } from "./book-opener.tsx";

/** The hedgehog as it is just now. */
export interface FlightsProps extends FigureProps {
  readonly mood: Mood;
}

/** Shows both, for as long as this is there. */
export function BookFlights({ mood, ...figure }: FlightsProps): ReactNode {
  return (
    <>
      <BookOpener isRolledUp={mood === "curled"} {...figure} />
      <BookCloser {...figure} />
    </>
  );
}
