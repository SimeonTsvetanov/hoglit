// Fetches the pictures of the deck (deck.tsx) before anybody goes there: with them at hand its door is there with the tap.
import { fetchPictures } from "../wings/when-drawn.ts";
import cabin from "./deck-cabin.svg";
import lamps from "./deck-lit.svg";
import deck from "./deck.svg";
import door from "./hatch.svg";

/** Does it, once however often it is called. */
export function fetchDeck(): void {
  fetchPictures([deck, lamps, door, cabin]);
}
