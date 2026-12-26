// What is seen while a recording is started or stopped: the sky of the look, the cover with its button, the notes, and the hedgehog with
// its headphones.
import type { ReactNode, Ref } from "react";
import { Icon } from "../../../shell/look/index.ts";
import { Figure, type FigureProps, Paws } from "../bringing/figure.tsx";
import { TrophyWords } from "../feasts/trophy-words.tsx";
import { SHEET_SIZE } from "../opening/poses.ts";
import headphones from "./headphones.svg";
import "../opening/opening.css";
import "./listening.css";

/** The address of the headphones for `use`. They are drawn for the head for which all clothes are. */
export const HEADPHONES = `${headphones}#headphones`;

interface ListeningSceneProps extends FigureProps {
  readonly ref: Ref<HTMLDivElement>;
  /** Whether it can hold the recording up, because it was heard to its end. */
  readonly hasTrophy?: boolean;
}

/** Draws it, out of sight until play-starting.ts or play-stopping.ts puts everything into its place. */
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
        <div className="listening-button">
          <span className="listening-play">
            <Icon name="play" />
          </span>
          <span className="listening-pause">
            <Icon name="pause" />
          </span>
        </div>
        <Notes />
      </div>
      <div className="opening-figure">
        <svg viewBox={`0 0 ${String(SHEET_SIZE)} ${String(SHEET_SIZE)}`}>
          <Figure
            {...figure}
            onHead={
              <g className="listening-headphones">
                <use href={HEADPHONES} />
              </g>
            }
          />
          <Paws />
        </svg>
      </div>
      {hasTrophy && <TrophyWords of="feast.heard" />}
    </div>
  );
}

/** Two notes that hold together. */
const PAIR =
  "M9 18V6l10-2v12M9 18a2.6 2 0 1 1-5.200 0 2.600 2 0 0 1 5.200 0zM19 16a2.600 2 0 1 1-5.200 0 2.600 2 0 0 1 5.200 0z";

/** Three notes that rise from the cover. */
function Notes(): ReactNode {
  return (
    <svg className="listening-notes" viewBox="0 0 24 24">
      <path d={PAIR} />
      <path d="M13 17V5q5 1 5 6M13 17a2.6 2 0 1 1-5.200 0 2.600 2 0 0 1 5.200 0z" />
      <path d={PAIR} />
    </svg>
  );
}
