// The end of both scenes: the book flies into the paws, and stars come out behind it.
import type { ReactNode } from "react";
import type { BookOnItsWay } from "../../../shell/import/index.ts";
import { BookProp } from "./book-prop.tsx";
import { DROP_COUNT } from "./drops.ts";
import { part } from "./find-parts.ts";
import { thingOf } from "./pictures.ts";

/** How many stars there are. */
export const STAR_COUNT = 9;

const numbered = (count: number, name: string): readonly string[] =>
  Array.from({ length: count }, (_, at) => `${name} ${String(at)}`);
const DROPS = numbered(DROP_COUNT, "drop");
const STARS = numbered(STAR_COUNT, "star");

/** Draws the book in the paws, and over all of it the drops and the stars. */
export function LiftedBook({ book }: { readonly book: BookOnItsWay | undefined }): ReactNode {
  return (
    <>
      <g {...part("held")}>
        <BookProp book={book} />
      </g>
      <g {...part("drops")} className="bringing-drops">
        {DROPS.map((name, at) => (
          <circle key={name} r={2 + ((at * 7) % 5)} display="none" />
        ))}
      </g>
      <g {...part("stars")}>
        {STARS.map((name) => (
          <use key={name} href={thingOf("star")} display="none" />
        ))}
      </g>
    </>
  );
}
