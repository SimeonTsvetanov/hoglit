// The two colours of a page that the reader has made. Their id says both, so whoever has the setting `pageColour` can paint
// the page without reading another record.
import * as z from "zod/mini";
import { defineRecord, type RecordKind, refusalOf, type SchemasOf } from "../contracts/index.ts";

/** A page of two colours, each written `#rrggbb` in small letters. */
export interface OwnPageColours {
  /** The colour of the letters. */
  readonly text: string;
  readonly paper: string;
}

/** The id of a pair: `3b2f2f-f3e9dc`, the text first. */
export type PairId = `${string}-${string}`;

const PAIR_ID = /^([\da-f]{6})-([\da-f]{6})$/;

function colourField(field: string) {
  const refusal = refusalOf(field, "a colour such as #3b2f2f");
  return z.string(refusal).check(z.regex(/^#[\da-f]{6}$/, refusal));
}

/** The kind `ownPageColours`. Its version is the number of the storage step that begins it. */
export const OWN_PAGE_COLOURS: RecordKind<OwnPageColours> = defineRecord({
  name: "ownPageColours",
  version: 20,
  fields: {
    text: colourField("text"),
    paper: colourField("paper"),
  } satisfies SchemasOf<OwnPageColours>,
});

/** Returns the id under which a pair is kept, and which `pageColour` of the reading settings then holds. */
export const idOfPair = ({ text, paper }: OwnPageColours): PairId =>
  `${text.slice(1)}-${paper.slice(1)}`;

/** Returns the two colours of an id, or nothing for a text that is none, such as "sepia". */
export function readPairId(id: string): OwnPageColours | undefined {
  const [, text, paper] = PAIR_ID.exec(id) ?? [];
  return text === undefined || paper === undefined
    ? undefined
    : { text: `#${text}`, paper: `#${paper}` };
}
