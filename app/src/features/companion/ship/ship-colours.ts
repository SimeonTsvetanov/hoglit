// The colours of what ship.css and catch.css draw themselves, beside the pictures. The ship follows the sun of the phone and not the
// look, as the room does (../room/room-colours.ts); whatever has words of its own stands on a panel of the look.
import { ROOM_COLOURS } from "../room/room-colours.ts";

/** The values, by the names that the style files ask for. `placeBy` sets them. */
export const SHIP_COLOURS = {
  /** The post between two cabins, round like a mast. */
  "--ship-post": "linear-gradient(90deg, #6B3A22, #B8683F 22%, #D58A58 48%, #A85C38 76%, #5E301C)",
  "--ship-shade": "#3A142855",
  /** The edge and the inside of a cabin that is still a dream. */
  "--ship-chalk": "#FFFFFFB0",
  "--ship-mist": "#FFFFFF24",
  /** The little plate with the level of a cabin, and what is written on it. */
  "--ship-paper": ROOM_COLOURS.paper,
  "--ship-ink": ROOM_COLOURS.ink,
  /** The light behind what was pulled out of the sea, the water and its drops. */
  "--ship-shine": "radial-gradient(#FFF6CF 10%, #FFD84F66 42%, transparent 68%)",
  "--ship-water": "radial-gradient(#BFEDE6 30%, #36A89F 72%)",
  "--ship-drop": "#8FE0D6",
} as const;
