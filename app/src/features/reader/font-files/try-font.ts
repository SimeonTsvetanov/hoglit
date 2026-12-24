// Lets the browser itself judge a font: whether it can draw with it, and whether it has Bulgarian letters.
import type { Bytes } from "@app/core/contracts";

/** What the browser says of a font. */
interface TriedFont {
  readonly hasCyrillic: boolean;
}

const NAME = "reader-tried-font";
/** Letters that no other alphabet lends. */
const LETTERS = "жщюЪ";

/** Tries a font out. Nothing when the browser cannot use the file. */
export async function tryFont(bytes: Bytes): Promise<TriedFont | undefined> {
  let face: FontFace;
  try {
    face = await new FontFace(NAME, bytes).load();
  } catch {
    return undefined;
  }
  document.fonts.add(face);
  const pen = document.createElement("canvas").getContext("2d");
  const widthIn = (family: string): number => {
    if (pen === null) return 0;
    pen.font = `100px ${family}`;
    return pen.measureText(LETTERS).width;
  };
  // A letter that the font lacks comes from the next one in the list. So with it the width does not hang on that one.
  const hasCyrillic = widthIn(`${NAME}, monospace`) === widthIn(`${NAME}, serif`);
  const canTell = widthIn("monospace") !== widthIn("serif");
  document.fonts.delete(face);
  return { hasCyrillic: hasCyrillic && canTell };
}
