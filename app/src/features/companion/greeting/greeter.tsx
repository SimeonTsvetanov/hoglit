// Greets whoever has just opened the app, when the shelf is what they see. Nothing is drawn until then.
import {
  type ReactNode,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { useIsTop } from "../../../shell/layers/index.ts";
import { isStill } from "../../../shell/look/index.ts";
import { endStart, isCoverOnWay, type StartScene, takeStart } from "../../../shell/motion/index.ts";
import { Figure, type FigureProps, Paws } from "../bringing/figure.tsx";
import { findAtHome } from "../opening/at-home.ts";
import { SHEET_SIZE } from "../opening/poses.ts";
import { Hedgehog } from "../ui/hedgehog.tsx";
import { whenDrawn } from "../wings/when-drawn.ts";
import { playGreeting } from "./play-greeting.ts";
import { whenOpened } from "./when-opened.ts";
import "./greeting.css";

/** Whoever does one of these has something else in mind: the scene ends, and the touch counts on the shelf. */
const BUSY = ["pointerdown", "keydown", "wheel", "scroll"] as const;

interface GreeterProps extends FigureProps {
  /** Told when it begins and when it is over: two scenes at once would be two hedgehogs. */
  readonly onChange: (isGreeting: boolean) => void;
}

/** Plays it each time, for as long as this is there. With less motion the hedgehog stays in its boat. */
export function Greeter({ onChange, ...figure }: GreeterProps): ReactNode {
  const isTop = useIsTop();
  const [isShown, setIsShown] = useState(false);
  const [start, setStart] = useState<StartScene>();
  const change = (next: boolean): void => {
    setIsShown(next);
    onChange(next);
  };
  const begin = useEffectEvent(() => {
    if (!isTop || isStill() || isCoverOnWay()) {
      endStart();
      return;
    }
    setStart(takeStart());
    change(true);
  });
  useEffect(() => whenOpened(begin), []);
  if (!isShown) return null;
  return createPortal(
    <Greeting
      start={start}
      onEnd={() => {
        change(false);
      }}
      {...figure}
    />,
    document.body,
  );
}

/** Finds the hedgehog in its boat, when the reader sees it there. */
function findInSight(): SVGSVGElement | undefined {
  const home = findAtHome();
  const place = home?.getBoundingClientRect();
  return home && place && place.width > 0 && place.top >= 0 ? home : undefined;
}

interface GreetingProps extends FigureProps {
  /** With what the app has begun, when that still covers the shelf. */
  readonly start: StartScene | undefined;
  readonly onEnd: () => void;
}

function Greeting({ start, onEnd, ...figure }: GreetingProps): ReactNode {
  const layer = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const end = useEffectEvent(onEnd);
  useLayoutEffect(() => {
    const [drawing, moving] = [layer.current, body.current];
    if (drawing === null || moving === null) return undefined;
    const over = new AbortController();
    const { signal } = over;
    for (const sign of BUSY) window.addEventListener(sign, end, { capture: true, signal });
    whenDrawn(drawing, signal, (isDrawn) => {
      const home = findInSight();
      if (!isDrawn || home === undefined) {
        end();
        return;
      }
      drawing.dataset["drawn"] = "";
      signal.addEventListener("abort", playGreeting(drawing, { figure: moving, home, start }, end));
    });
    return () => {
      over.abort();
      start?.leave();
    };
  }, [start]);
  return (
    <div className="greeting" aria-hidden="true" ref={layer}>
      <div className="opening-figure" ref={body}>
        <svg viewBox={`0 0 ${String(SHEET_SIZE)} ${String(SHEET_SIZE)}`}>
          <Figure {...figure} />
          <Paws />
        </svg>
      </div>
      <div className="opening-ball">
        <Hedgehog className="opening-rolled" mood="curled" {...figure} />
      </div>
    </div>
  );
}
