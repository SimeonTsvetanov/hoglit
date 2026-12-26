// What both scenes get, and how they are played.
import type { BookOnItsWay } from "../../../shell/import/index.ts";
import type { FigureProps } from "./figure.tsx";
import type { Arrival } from "./rope-run.ts";
import type { Stage } from "./stage.ts";

/** What a scene draws. */
export interface SceneProps extends FigureProps {
  readonly stage: Stage;
  readonly book: BookOnItsWay | undefined;
}

/** What the scene has to say just now. */
export type Moment =
  /** It goes on, and the hedgehog rests or waits. */
  | "waits"
  /** It pulls at this moment. */
  | "pulls"
  /** The book is nearly there, or has bitten. */
  | "nearly"
  /** The book is in its paws. */
  | "there";

/** A scene that is played: it remembers where it stands. */
export interface Play {
  /**
   * Moves everything on by so many seconds and draws it.
   *
   * @returns What it has to say, and for how many seconds the book has been in the paws.
   */
  readonly move: (seconds: number, arrival: Arrival) => PlayedMoment;
  /** Draws it as it stands, without any motion. */
  readonly settle: (arrival: Arrival) => PlayedMoment;
}

/** The answer of a scene. */
export interface PlayedMoment {
  readonly moment: Moment;
  /** How much of the file is there. It never runs ahead of the raft. */
  readonly percent: number;
  /** Missing while the book is not there. */
  readonly heldFor: number | undefined;
}
