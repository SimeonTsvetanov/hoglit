// The hedgehog puts back every text that is closed. Nothing is drawn until then.
import {
  type ReactNode,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { type Landing, playLandingsWith } from "../../../shell/motion/index.ts";
import type { FigureProps } from "../bringing/figure.tsx";
import { OpeningScene } from "./opening-scene.tsx";
import { playClosing } from "./play-closing.ts";

/** Shows each book on its way back to its cover, for as long as this is there. */
export function BookCloser(figure: FigureProps): ReactNode {
  const [landing, setLanding] = useState<Landing>();
  useEffect(
    () =>
      playLandingsWith((next) => {
        setLanding(next);
        return {
          end: () => {
            setLanding(undefined);
            next.onEnd();
          },
        };
      }),
    [],
  );
  if (landing === undefined) return null;
  const end = (): void => {
    setLanding(undefined);
    landing.onEnd();
  };
  return createPortal(<Closing {...{ figure, landing }} onEnd={end} />, document.body);
}

interface ClosingProps {
  readonly figure: FigureProps;
  readonly landing: Landing;
  readonly onEnd: () => void;
}

function Closing({ figure, landing, onEnd }: ClosingProps): ReactNode {
  const layer = useRef<HTMLDivElement>(null);
  const play = useEffectEvent(() =>
    layer.current === null ? undefined : playClosing(layer.current, landing, onEnd),
  );
  // Before anything is painted: the page has to seem to stay where it was. It is played once for each book.
  useLayoutEffect(() => play(), [landing]);
  return <OpeningScene ref={layer} hasBall {...figure} />;
}
