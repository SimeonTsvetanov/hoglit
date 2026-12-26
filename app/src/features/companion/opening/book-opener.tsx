// The hedgehog opens every book that is taken off the shelf. Nothing is drawn until then.
import { type ReactNode, useEffect, useRef, useState } from "react";
import { createPortal, flushSync } from "react-dom";
import { playFlightsWith } from "../../../shell/motion/index.ts";
import type { FigureProps } from "../bringing/figure.tsx";
import { OpeningScene } from "./opening-scene.tsx";
import { playOpening } from "./play-opening.ts";

interface BookOpenerProps extends FigureProps {
  /** Nobody has read for long: it comes as a ball, and unrolls. */
  readonly isRolledUp: boolean;
}

/** Shows each cover on its way into its book, for as long as this is there. */
export function BookOpener({ isRolledUp, ...figure }: BookOpenerProps): ReactNode {
  const [isOpening, setIsOpening] = useState(false);
  const layer = useRef<HTMLDivElement>(null);
  useEffect(
    () =>
      playFlightsWith((lift) => {
        // Drawn at once, because the cover has to fly off in the frame after the tap.
        flushSync(() => {
          setIsOpening(true);
        });
        const end = (): void => {
          setIsOpening(false);
        };
        if (layer.current !== null) {
          try {
            return playOpening(layer.current, {
              ...lift,
              onEnd: () => {
                end();
                lift.onEnd();
              },
            });
          } catch (cause: unknown) {
            console.error("The hedgehog cannot open a book, so its cover opens by itself:", cause);
          }
        }
        end(); // or the empty scene would lie over the shelf
        return undefined;
      }),
    [],
  );
  // Over every layer of the app, and not inside the button that the hedgehog of the shelf is.
  return (
    isOpening &&
    createPortal(<OpeningScene ref={layer} hasBall={isRolledUp} {...figure} />, document.body)
  );
}
