// The hedgehog that hangs up what the reader has given a place in the room: on its ladder, with the thing over its head and a hammer.
import type { ReactNode, Ref } from "react";
import { Sparks } from "../feasts/sparks.tsx";
import type { ThingCode } from "../thing-codes.ts";
import { Hedgehog, type FigureProps } from "../ui/hedgehog.tsx";
import { ThingIcon } from "../ui/thing.tsx";
import hammer from "./hammer.svg";
import "./hanging.css";

/** The address of the hammer for `use`. */
export const HAMMER = `${hammer}#hammer`;

interface HangingSceneProps extends FigureProps {
  readonly ref: Ref<HTMLDivElement>;
  readonly thing: ThingCode;
}

/** Draws it, out of sight until play-hanging.ts puts everything into its place. */
export function HangingScene({ ref, thing, ...figure }: HangingSceneProps): ReactNode {
  return (
    // `flight` as every way of a cover has it: for the tests, and for whoever looks for it in the tools of the browser.
    <div className="flight hanging" aria-hidden="true" ref={ref}>
      <div className="hanging-ladder" />
      <div className="hanging-figure">
        <div className="hanging-body">
          <Hedgehog className="hanging-hedgehog" {...figure} />
          <div className="hanging-hammer">
            <svg viewBox="0 0 304 376">
              <use href={HAMMER} width="304" height="376" />
            </svg>
          </div>
        </div>
        <div className="hanging-thing">
          <ThingIcon of={thing} />
        </div>
      </div>
      <Sparks />
    </div>
  );
}
