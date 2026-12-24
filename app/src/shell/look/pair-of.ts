// Reads the two colours of a page colour, for whoever wants to change them.
import { type OwnPageColours, readPairId, writeHex } from "@app/core/library";
import type { ShownColour } from "./page-colours.ts";

/** Returns the two colours of any page colour. Only the browser knows those of a look, so it is asked with a hidden element. */
export function pairOf(colour: ShownColour): OwnPageColours {
  const own = readPairId(colour);
  if (own !== undefined) return own;
  const probe = document.createElement("i");
  probe.hidden = true;
  probe.dataset["pageColour"] = colour;
  document.body.append(probe);
  probe.style.color = "var(--look-on-paper)";
  probe.style.backgroundColor = "var(--look-paper)";
  const { color, backgroundColor } = getComputedStyle(probe);
  const pair = { text: hexOf(color), paper: hexOf(backgroundColor) };
  probe.remove();
  return pair;
}

/** Reads `rgb(1, 2, 3)`, the form in which every browser answers. */
function hexOf(answer: string): string {
  const [red = 0, green = 0, blue = 0] = (answer.match(/\d+/g) ?? []).map(Number);
  return writeHex([red, green, blue]);
}
