// The hedgehog that looks at a picture of the book through its monocle. It hops into sight, unfolds the glass before its eye, and the
// reader goes through it to the picture.
import { type ReactNode, useEffectEvent, useLayoutEffect, useRef } from "react";
import type { MonocleProps } from "../../../shell/layers/index.ts";
import { figureOf } from "../bringing/figure-of.ts";
import { headOf } from "../drawing.ts";
import { Hedgehog, type FigureProps, ON_THE_LARGER_SHEET } from "../ui/hedgehog.tsx";
import { useCompanion } from "../use-companion.ts";
import { whenDrawn } from "../wings/when-drawn.ts";
import drawings from "./monocle.svg";
import { playMonocle } from "./play-monocle.ts";
import "./monocle.css";

/** Draws it with the clothes that it wears now. Nothing until it is known how old it is. */
export function LookingHedgehog({ context, ...way }: MonocleProps): ReactNode {
  const view = useCompanion(context);
  return view.state === "reading" ? null : <Looking {...way} {...figureOf(view)} />;
}

type LookingProps = Omit<MonocleProps, "context"> & FigureProps;

function Looking({ seen, onBegin, onThrough, ...figure }: LookingProps): ReactNode {
  const scene = useRef<HTMLDivElement>(null);
  const begin = useEffectEvent(onBegin);
  const end = useEffectEvent(onThrough);
  useLayoutEffect(() => {
    const [drawing, through] = [scene.current, seen.current];
    if (drawing === null || through === null) return undefined;
    const over = new AbortController();
    const { signal } = over;
    // A tap ends it too (below). Neither a key nor a tap is kept from what it does otherwise, such as closing the picture.
    window.addEventListener("keydown", end, { signal });
    whenDrawn(drawing, signal, (isDrawn) => {
      if (!isDrawn) return; // the shell opens the picture without it
      drawing.dataset["drawn"] = "";
      begin();
      signal.addEventListener("abort", playMonocle(drawing, through, end));
    });
    return () => {
      over.abort();
    };
  }, [seen]);
  return (
    <div className="monocle" aria-hidden="true" ref={scene} onClick={onThrough}>
      <div className="monocle-world">
        <div className="monocle-figure">
          <Hedgehog className="monocle-body" {...figure} />
          <div className="monocle-hand">
            <Piece age={figure.age} name="hand" />
            <div className="monocle-ring">
              <Piece age={figure.age} name="ring" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** A part of the monocle, on a sheet as large as that of the hedgehog and drawn onto its head. */
function Piece({ age, name }: Pick<FigureProps, "age"> & { readonly name: string }): ReactNode {
  return (
    <svg viewBox="0 0 304 376">
      <g transform={ON_THE_LARGER_SHEET}>
        <g transform={headOf(age)}>
          {name === "ring" && <circle className="monocle-glass" cx="250" cy="212" r="46" />}
          <use href={`${drawings}#${name}`} />
        </g>
      </g>
    </svg>
  );
}
