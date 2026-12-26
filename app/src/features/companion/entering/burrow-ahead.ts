// Fetches the pictures of the burrow (burrow.tsx) before anybody goes there: with them at hand its door is there with the tap.
import { fetchPictures } from "../wings/when-drawn.ts";
import lamps from "./burrow-lit.svg";
import hill from "./burrow.svg";
import door from "./door.svg";

/** Does it, once however often it is called. */
export function fetchBurrow(): void {
  fetchPictures([hill, lamps, door]);
}
