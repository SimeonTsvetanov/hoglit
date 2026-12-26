// What is seen while a book opens: the sky of the look, the book with its own cover, and the hedgehog that opens it.
import type { ReactNode, Ref } from "react";
import { Figure, type FigureProps, Paws } from "../bringing/figure.tsx";
import { SHEET_SIZE } from "./poses.ts";
import "./opening.css";

/** The lines of a page, in per cent of its width: nobody can read them, but one sees that it is a text. */
const LINES = [58, 0, 92, 96, 90, 95, 64, 0, 94, 91, 96, 88, 93, 47];

interface OpeningSceneProps extends FigureProps {
  readonly ref: Ref<HTMLDivElement>;
}

/** Draws it, out of sight until play-opening.ts puts everything into its place. */
export function OpeningScene({ ref, ...figure }: OpeningSceneProps): ReactNode {
  return (
    // `flight` as the plain one has it: for the tests, and for whoever looks for it in the tools of the browser.
    <div className="flight opening" aria-hidden="true" ref={ref}>
      <div className="opening-sky" />
      <div className="opening-world">
        <div className="opening-book">
          <div className="opening-page">
            <div className="opening-lines">
              <svg viewBox="0 0 100 150" preserveAspectRatio="none">
                {LINES.map((long, at) => (
                  <path
                    key={`${String(at)} ${String(long)}`}
                    d={`M12 ${String(20 + at * 8.6)}h${String(long * 0.76)}`}
                  />
                ))}
              </svg>
            </div>
            <div className="opening-shade" />
          </div>
          <div className="opening-cover">
            <div className="opening-back" />
            <div className="opening-front" />
          </div>
        </div>
        <div className="opening-figure">
          <svg viewBox={`0 0 ${String(SHEET_SIZE)} ${String(SHEET_SIZE)}`}>
            <Figure {...figure} />
            <Paws />
          </svg>
        </div>
      </div>
    </div>
  );
}
