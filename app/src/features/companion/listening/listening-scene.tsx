// What is seen while a recording is opened or put back: the sky of the look, the cover, the notes, and the hedgehog with its headphones.
import type { ReactNode, Ref } from "react";
import { Figure, type FigureProps, Paws } from "../bringing/figure.tsx";
import { CUTS } from "../bringing/pictures.ts";
import { TrophyWords } from "../feasts/trophy-words.tsx";
import { SHEET_SIZE } from "../opening/poses.ts";
import headphones from "./headphones.svg";
import "../opening/opening.css";
import "./listening.css";

/** The address of the headphones for `use`. They are drawn for the head for which all clothes are. */
export const HEADPHONES = `${headphones}#headphones`;

/** The sheet of the hedgehog, as ../opening/poses.ts places it. */
const SHEET = `0 0 ${String(SHEET_SIZE)} ${String(SHEET_SIZE)}`;

interface ListeningSceneProps extends FigureProps {
  readonly ref: Ref<HTMLDivElement>;
  /** Whether it can hold the recording up, because it was heard to its end. */
  readonly hasTrophy?: boolean;
}

/** Draws it, out of sight until play-putting-on.ts or play-taking-off.ts puts everything into its place. */
export function ListeningScene({
  ref,
  hasTrophy = false,
  ...figure
}: ListeningSceneProps): ReactNode {
  return (
    // `flight` as every way of a cover has it: for the tests, and for whoever looks for it in the tools of the browser.
    <div className="flight opening listening" aria-hidden="true" ref={ref}>
      <div className="opening-sky" />
      <div className="opening-book">
        <div className="listening-front" />
        <Notes />
      </div>
      <div className="opening-figure">
        <Body {...figure} />
      </div>
      {hasTrophy && <TrophyWords of="feast.heard" />}
    </div>
  );
}

/**
 * Draws the hedgehog on three sheets that lie on one another: itself, its headphones, and its paws over them.
 *
 * The headphones move, and what moves in a scene is a box and no part of a drawing: a phone moves a box as a finished picture, and a
 * part of a drawing it draws anew in every frame (docs/DECISIONS.md, 2026-12-28). listening-pieces.ts lays them onto the head.
 */
function Body(figure: FigureProps): ReactNode {
  return (
    <div className="listening-body">
      <svg viewBox={SHEET}>
        <Figure {...figure} />
      </svg>
      <span className="listening-headphones">
        <svg viewBox={SHEET}>
          <g>
            <g transform={CUTS[figure.age].headAt}>
              <use href={HEADPHONES} />
            </g>
          </g>
        </svg>
      </span>
      <svg viewBox={SHEET}>
        <Paws />
      </svg>
    </div>
  );
}

/** Two notes that hold together. */
const PAIR =
  "M9 18V6l10-2v12M9 18a2.6 2 0 1 1-5.200 0 2.600 2 0 0 1 5.200 0zM19 16a2.600 2 0 1 1-5.200 0 2.600 2 0 0 1 5.200 0z";
/** One alone. */
const ONE = "M13 17V5q5 1 5 6M13 17a2.6 2 0 1 1-5.200 0 2.600 2 0 0 1 5.200 0z";

/** Three notes that rise from the cover. */
function Notes(): ReactNode {
  return (
    <div className="listening-notes">
      <Note shape={PAIR} />
      <Note shape={ONE} />
      <Note shape={PAIR} />
    </div>
  );
}

/** Draws one note in a box of its own, because it moves by itself (see `Body`). */
function Note({ shape }: { readonly shape: string }): ReactNode {
  return (
    <span className="listening-note">
      <svg viewBox="0 0 24 24">
        <path d={shape} />
      </svg>
    </span>
  );
}
