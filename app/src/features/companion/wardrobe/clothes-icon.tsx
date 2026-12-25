// The picture of one piece alone, for the wardrobe. All of them are drawn on the head of the hedgehog.
import type { WearPlace } from "@app/core/companion";
import type { ReactNode } from "react";
import { drawingOfClothes } from "./drawn-clothes.ts";
import type { WornCode } from "./worn.ts";
import "./clothes-icon.css";

/** Which part of the sheet each place takes. */
const SHOWN_OF: Readonly<Record<WearPlace, string>> = {
  head: "70 -74 260 208",
  eyes: "70 125 260 208",
  neck: "90 214 220 176",
};

interface ClothesIconProps {
  readonly place: WearPlace;
  /** Without one it shows that nothing is worn. */
  readonly piece?: WornCode | undefined;
  /** `true` shows only its shape. */
  readonly isLocked?: boolean;
}

/** Draws the piece beside words, which say what it is. */
export function ClothesIcon({ place, piece, isLocked = false }: ClothesIconProps): ReactNode {
  return (
    <svg
      className="clothes-icon"
      viewBox={piece ? SHOWN_OF[place] : "0 0 50 40"}
      data-locked={isLocked || undefined}
      aria-hidden="true"
    >
      {piece ? (
        <use href={drawingOfClothes(piece)} />
      ) : (
        <path className="clothes-nothing" d="M25 9a11 11 0 1 0 .01 0M17.300 27.700L32.700 12.300" />
      )}
    </svg>
  );
}
