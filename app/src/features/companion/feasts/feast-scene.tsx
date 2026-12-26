// What is seen while the hedgehog celebrates: itself, the sparks, a gift on a parachute, and a few words, which a screen reader speaks.
import { type ReactNode, useEffectEvent, useLayoutEffect, useRef } from "react";
import { isStill } from "../../../shell/look/index.ts";
import { fillText, useWords } from "../../../shell/words/index.ts";
import { Figure, type FigureProps, Paws } from "../bringing/figure.tsx";
import { SHEET_SIZE } from "../opening/poses.ts";
import { companionWords } from "../words.ts";
import { whenDrawn } from "../wings/when-drawn.ts";
import type { Feast } from "./due-feasts.ts";
import present from "./present.svg";
import parachute from "./parachute.svg";
import { playGoal } from "./play-goal.ts";
import { playLevel } from "./play-level.ts";
import { Sparks } from "./sparks.tsx";
import "./feast-scene.css";

const PLAYS = { goal: playGoal, level: playLevel } as const;
/** So long the words stay when nothing may move. */
const READ_MS = 4000;

interface FeastSceneProps extends FigureProps {
  readonly feast: Feast;
  readonly level: number;
  /** Called when nothing is shown any more. */
  readonly onEnd: () => void;
}

/** Draws it over the shelf, and plays it once. With less motion, or when its drawings do not come, only the words are there. */
export function FeastScene({ feast, level, onEnd, ...figure }: FeastSceneProps): ReactNode {
  const say = useWords(companionWords);
  const layer = useRef<HTMLDivElement>(null);
  const end = useEffectEvent(onEnd);
  useLayoutEffect(() => {
    const { current: drawing } = layer;
    if (drawing === null) return undefined;
    const over = new AbortController();
    whenDrawn(drawing, over.signal, (isDrawn) => {
      drawing.dataset["drawn"] = "";
      if (isDrawn && !isStill()) {
        over.signal.addEventListener("abort", PLAYS[feast](drawing, end));
        return;
      }
      drawing.dataset["still"] = "";
      const reading = setTimeout(end, READ_MS);
      over.signal.addEventListener("abort", () => {
        clearTimeout(reading);
      });
    });
    return () => {
      over.abort();
    };
  }, [feast]);
  return (
    // `flight` as every scene has it: for the tests, and for whoever looks for it in the tools of the browser.
    <div className="flight feast" data-feast={feast} role="status" ref={layer}>
      <div className="feast-veil" />
      <div className="feast-figure" aria-hidden="true">
        {feast === "level" && (
          <div className="feast-gift">
            <img className="feast-parachute" src={parachute} alt="" />
            <img className="feast-box" src={present} alt="" />
          </div>
        )}
        <svg viewBox={`0 0 ${String(SHEET_SIZE)} ${String(SHEET_SIZE)}`}>
          <Figure {...figure} />
          <Paws />
        </svg>
      </div>
      <Sparks />
      <p className="feast-words">
        {feast === "goal" ? (
          say("feast.goal")
        ) : (
          <>
            <strong>{fillText(say("growth.level"), { level: String(level) })}</strong>
            {say("feast.gift")}
          </>
        )}
      </p>
    </div>
  );
}
