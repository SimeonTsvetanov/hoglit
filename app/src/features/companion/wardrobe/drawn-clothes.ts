// Where each piece of clothing is drawn.
import BEANIE from "../pictures/beanie.svg";
import CLOTHES from "./clothes.svg";
import type { WornCode } from "./worn.ts";

/** The address of a drawing for `use`. The beanie has a file of its own: every hedgehog begins with it, so it is there at once. */
export const drawingOfClothes = (code: WornCode): string =>
  `${code === "beanie" ? BEANIE : CLOTHES}#${code}`;
