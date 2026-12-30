// The picture of the book at which the reader looks closer.
import type { TappedPicture } from "@app/core/contracts";
import { openScreen } from "../../../shell/layers/index.ts";

/** A picture, and the book in which it stands. */
export interface LookedAt extends TappedPicture {
  readonly bookId: string;
}

let lookedAt: LookedAt | undefined;

/** Returns the one whose glass was tapped last. `undefined` after a new start, for a screen that the history brings back. */
export const pictureLookedAt = (): LookedAt | undefined => lookedAt;

/** Opens a picture over the book. */
export function lookAtPicture(bookId: string, picture: TappedPicture): void {
  lookedAt = { bookId, ...picture };
  openScreen("alert.picture", { bookId });
}
