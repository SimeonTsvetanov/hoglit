// Which of the approved drawings shows which age. There are three, and six ages: each stands for two of them until the others
// are drawn.
import type { Age } from "@app/core/companion";
import boat from "./pictures/boat.svg";
import grown from "./pictures/hedgehog-grown.svg";
import old from "./pictures/hedgehog-old.svg";
import young from "./pictures/hedgehog-young.svg";

/** The address of the boat alone. */
export const BOAT: string = boat;

const BY_AGE: Readonly<Record<Age, string>> = {
  baby: young,
  littleOne: young,
  explorer: young,
  bookLover: grown,
  storyteller: grown,
  sage: old,
};

/** Returns the address of the drawing of the hedgehog at an age. */
export function drawingOf(age: Age): string {
  return BY_AGE[age];
}
