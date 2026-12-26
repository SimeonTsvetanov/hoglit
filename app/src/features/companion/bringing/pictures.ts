// The drawings of the two scenes in which the hedgehog brings a book. The hedgehog is in parts here, so that each can move: they are
// cut out of the drawings in ../pictures/, and app/test/hedgehog-drawings.test.ts sees to it that they stay the same.
import type { Age } from "@app/core/companion";
import eyes from "./pictures/bodli-eyes.svg";
import face from "./pictures/bodli-face.svg";
import grownBody from "./pictures/bodli-grown-body.svg";
import grownHead from "./pictures/bodli-grown-head.svg";
import oldBody from "./pictures/bodli-old-body.svg";
import oldHead from "./pictures/bodli-old-head.svg";
import youngBody from "./pictures/bodli-young-body.svg";
import youngHead from "./pictures/bodli-young-head.svg";
import faces from "./pictures/faces.svg";
import things from "./pictures/things.svg";

/** What differs between the drawings. */
interface Cut {
  readonly body: string;
  readonly head: string;
  /** From the head for which all clothes are drawn to the head on this body. */
  readonly headAt: string;
  /** The colour of its sleeves. */
  readonly sleeve: string;
}

const YOUNG: Cut = {
  body: youngBody,
  head: youngHead,
  headAt: "translate(0 0)",
  sleeve: "#2D958D",
};
const GROWN: Cut = {
  body: grownBody,
  head: grownHead,
  headAt: "translate(38 7.74) scale(.81)",
  sleeve: "#387F57",
};
const OLD: Cut = {
  body: oldBody,
  head: oldHead,
  headAt: "translate(48 12) scale(.76)",
  sleeve: "#2D3888",
};

/** The parts of each age. */
export const CUTS: Readonly<Record<Age, Cut>> = {
  baby: YOUNG,
  littleOne: YOUNG,
  explorer: YOUNG,
  bookLover: GROWN,
  storyteller: GROWN,
  sage: OLD,
};

/** What every age has: the open eyes, and the face without eyes and mouth. */
export const FACE = { eyes, face } as const;

type Look = "glad" | "strain" | "smile" | "teeth" | "laugh" | "paw";

/** Returns the address of closed eyes, of a mouth or of a paw, for `use`. */
export const lookOf = (name: Look): string => `${faces}#${name}`;

type Thing =
  | "posts"
  | "dock"
  | "bollard"
  | "raft"
  | "float"
  | "hook"
  | "fin"
  | "swimmer"
  | "swimmer-tail"
  | "cloud"
  | "star"
  | "surprise"
  | "pages"
  | "spine";

/** Returns the address of a thing around the hedgehog, for `use`. */
export const thingOf = (name: Thing): string => `${things}#${name}`;

/** The colours of what is drawn anew in every frame, those of the things beside it. */
export const COLOURS = {
  sun: "#FFEBB8",
  ropeEdge: "#8D5A34",
  rope: "#E6B27A",
  ropeTurn: "#B77B48",
  coil: "#E9B87E",
  coilShade: "#D9A066",
  rodEdge: "#5E2C1C",
  rod: "#C98455",
  line: "#FFF4E2",
} as const;
