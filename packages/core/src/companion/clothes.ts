// What the hedgehog can wear: one piece with every finished book.

/** Where something is worn. */
export const WEAR_PLACES = ["head", "eyes", "neck"] as const;
/** One of the three. */
export type WearPlace = (typeof WEAR_PLACES)[number];

/** A piece of clothing: its permanent code, and where it is worn. */
interface Piece {
  readonly code: string;
  readonly on: WearPlace;
}

/**
 * All of them, in the order in which finished books bring them. A code is never renamed and the order never changes, or readers
 * would lose what they have. New ones go to the end.
 */
export const CLOTHES = [
  { code: "scarf", on: "neck" },
  { code: "sunglasses", on: "eyes" },
  { code: "beret", on: "head" },
  { code: "bow-tie", on: "neck" },
  { code: "straw-hat", on: "head" },
  { code: "star-glasses", on: "eyes" },
  { code: "neckerchief", on: "neck" },
  { code: "flower-wreath", on: "head" },
  { code: "monocle", on: "eyes" },
  { code: "party-hat", on: "head" },
  { code: "striped-scarf", on: "neck" },
  { code: "heart-glasses", on: "eyes" },
  { code: "detective-hat", on: "head" },
  { code: "pearls", on: "neck" },
  { code: "wizard-hat", on: "head" },
  { code: "half-glasses", on: "eyes" },
  { code: "lei", on: "neck" },
  { code: "chef-hat", on: "head" },
  { code: "bell", on: "neck" },
  { code: "eye-patch", on: "eyes" },
  { code: "pirate-hat", on: "head" },
  { code: "ruff", on: "neck" },
  { code: "top-hat", on: "head" },
  { code: "crown", on: "head" },
] as const satisfies readonly Piece[];

/** The permanent code of a piece of clothing. */
export type ClothesCode = (typeof CLOTHES)[number]["code"];

/** Lists what so many finished books have brought. */
export const clothesOf = (finishedBooks: number): readonly ClothesCode[] =>
  CLOTHES.slice(0, Math.max(0, finishedBooks)).map(({ code }) => code);

/** Says whether this version knows a code that was read from the storage. */
export const isClothesCode = (code: string): code is ClothesCode =>
  CLOTHES.some((piece) => piece.code === code);
