// What a page is made of: the letters, which are sharp, the paper with its photos, which is soft, and the colours of the letters. So a scan
// is a tenth as large as one that is a photo from edge to edge.
import type { Bytes, Result } from "@app/core/contracts";
import { failDamaged, failNotUnpacked, failTooLarge } from "@app/engines/books";
import { b16 } from "../document/large-numbers.ts";
import type { Chunk } from "../document/read-chunks.ts";
import { type Letters, readLetters } from "../letters/read-letters.ts";
import type { Shape } from "../letters/shape.ts";
import { MOST_PARTS_OF_PICTURE, MOST_POINTS } from "../limits.ts";
import type { Size } from "../waves/undo-waves.ts";
import { WavePicture } from "../waves/wave-picture.ts";
import { type Palette, readPalette } from "./read-palette.ts";

/** Which way the page is turned before it is shown. */
export type Turn = "none" | "left" | "right" | "over";

/** The layers of a page, each `undefined` when the page has none. */
export interface Layers {
  readonly size: Size;
  readonly turn: Turn;
  readonly letters: Letters | undefined;
  /** The paper, and everything on it that is no letter. */
  readonly paper: WavePicture | undefined;
  /** The colours of the letters: a small picture, or one colour for each letter. */
  readonly ink: WavePicture | Palette | undefined;
}

/** Packings from other programs, which hardly any book has. */
const NOT_READ = ["Smmr", "BGjp", "FGjp", "BG2k", "FG2k"];

const TURNS: ReadonlyMap<number, Turn> = new Map([
  [6, "left"],
  [2, "over"],
  [5, "right"],
]);

/** Reads the layers of a page. */
export function readPage(chunks: readonly Chunk[]): Result<Layers> {
  const all = (wanted: string): readonly Bytes[] =>
    chunks.filter(({ name }) => name === wanted).map(({ bytes }) => bytes);
  const [info] = all("INFO");
  if (info === undefined || info.length < 4) return failDamaged("The page does not say its size.");
  const size = { width: b16(info, 0), height: b16(info, 2) };
  if (size.width * size.height === 0) return failDamaged("The page has no points.");
  if (size.width * size.height > MOST_POINTS) return failTooLarge("The page has too many points.");
  const foreign = NOT_READ.find((name) => all(name).length > 0);
  if (foreign !== undefined) return failNotUnpacked(`The page has a layer of the kind ${foreign}.`);
  const [mask] = all("Sjbz");
  const letters = mask === undefined ? undefined : readLetters(mask, readShared(all("Djbz")));
  if (mask !== undefined && letters === undefined) return failDamaged("The letters are broken.");
  const [palette] = all("FGbz");
  const ink = palette === undefined ? readPicture(all("FG44")) : readPalette(palette);
  const turn = TURNS.get((info[9] ?? 0) & 7) ?? "none";
  return { ok: true, value: { size, turn, letters, paper: readPicture(all("BG44")), ink } };
}

/** The shapes that the page has in common with others. One list can go on from another. */
const readShared = (lists: readonly Bytes[]): readonly Shape[] =>
  lists.reduce<readonly Shape[]>((known, list) => readLetters(list, known)?.shapes ?? [], []);

/** Parts behind a broken one cannot be read. What came before them shows the picture, a little softer. */
function readPicture(parts: readonly Bytes[]): WavePicture | undefined {
  const picture = new WavePicture();
  for (const part of parts.slice(0, MOST_PARTS_OF_PICTURE)) if (!picture.add(part)) break;
  return picture.size.width === 0 ? undefined : picture;
}
