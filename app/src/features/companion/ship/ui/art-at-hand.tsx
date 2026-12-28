// Fetches what the next place is drawn with, so that nothing is missing on the way to it.
import { type CabinCode, isFurnitureCode } from "@app/core/companion";
import type { ReactNode } from "react";
import type { Arrangement } from "../../room/arrangement.ts";
import { drawingOfFurniture, pictureOfCabin, SHIP } from "../pictures.ts";

interface ArtAtHandProps {
  readonly cabins: readonly CabinCode[];
  readonly placed: Arrangement["placed"];
}

/** Keeps the sheets of the ship, of all open cabins and of their furniture out of sight. */
export function ArtAtHand({ cabins, placed }: ArtAtHandProps): ReactNode {
  const drawings = new Set([
    `${SHIP}#tile-home`,
    ...cabins.flatMap((cabin) => {
      const picture = pictureOfCabin(cabin);
      return picture === undefined ? [] : [`${picture}#fixture`];
    }),
    ...[...placed.values()].filter(isFurnitureCode).map(drawingOfFurniture),
  ]);
  return (
    <svg className="wings" aria-hidden="true">
      {Array.from(drawings, (drawing) => (
        <use key={drawing} href={drawing} />
      ))}
    </svg>
  );
}
