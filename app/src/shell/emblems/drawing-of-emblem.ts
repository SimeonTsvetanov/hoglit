// Where the emblems are.
import type { RewardCode, SealMetal } from "@app/core/rewards";

/** The name of a drawing in `emblems.svg`. */
export type EmblemCode = `reward-${RewardCode}` | `seal-${SealMetal}`;

/** Returns the address of an emblem, for `use` in a drawing. Its sheet is 64 by 64. */
export const drawingOfEmblem = (code: EmblemCode): string =>
  // Not imported: the door of a shell module is also loaded by Node, which knows no pictures.
  `${new URL("./emblems.svg", import.meta.url).href}#${code}`;
