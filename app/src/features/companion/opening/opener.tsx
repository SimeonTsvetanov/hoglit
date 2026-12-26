// Shows covers on their way into their books, with one kind of scene. Nothing is drawn until then.
import { takeFinished } from "../feasts/finished-now.ts";
import { type ReactNode, type Ref, useEffect, useEffectEvent, useRef, useState } from "react";
import { createPortal, flushSync } from "react-dom";
import { type Flight, type Lift, playFlightsWith } from "../../../shell/motion/index.ts";

interface OpenerProps {
  /** Tells whether this is the scene for it. */
  readonly isFor: (lift: Lift) => boolean;
  /** Plays it in the element that `children` has drawn. */
  readonly play: (layer: HTMLElement, lift: Lift) => Flight;
  /** Draws the scene. */
  readonly children: (ref: Ref<HTMLDivElement>) => ReactNode;
}

/** Shows each cover for which it is, for as long as this is there. */
export function Opener({ children, ...own }: OpenerProps): ReactNode {
  const [isOpening, setIsOpening] = useState(false);
  const layer = useRef<HTMLDivElement>(null);
  const isFor = useEffectEvent(own.isFor);
  const play = useEffectEvent(own.play);
  useEffect(
    () =>
      playFlightsWith((lift) => {
        takeFinished(); // that was the book before
        if (!isFor(lift)) return undefined;
        // Drawn at once, because the cover has to fly off in the frame after the tap.
        flushSync(() => {
          setIsOpening(true);
        });
        const end = (): void => {
          setIsOpening(false);
        };
        if (layer.current !== null) {
          try {
            return play(layer.current, {
              ...lift,
              onEnd: () => {
                end();
                lift.onEnd();
              },
            });
          } catch (cause: unknown) {
            console.error("The hedgehog cannot open a book, so it opens by itself:", cause);
          }
        }
        end(); // or the empty scene would lie over the shelf
        return undefined;
      }),
    [],
  );
  // Over every layer of the app, and not inside the button that the hedgehog of the shelf is.
  return isOpening && createPortal(children(layer), document.body);
}
