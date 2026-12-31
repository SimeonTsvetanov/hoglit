// The lists of the narrator with a handful of words in each. For tests only: the real ones come with the voices.
import { LIST_BREAK, type Lists, readLists } from "../lists.ts";

/** Returns the lists as their file has them: the pieces, two kinds of capitals, English, several stresses, and two for a last "а". */
export const writeSmallLists = (): string =>
  [
    ["[PAD]", "[UNK]", "[CLS]", "[SEP]", "мира", "намери", "таралеж", "##а"].join("\n"),
    "БНТ\tбе не тѐ",
    "USB\tю ес бѝ",
    "house\tх+аус",
    "",
    "чета",
    "",
  ].join(LIST_BREAK);

/** Returns them read. */
export const createSmallLists = (): Lists => readLists(writeSmallLists());
