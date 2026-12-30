// The way into a picture: the hedgehog looks at it through its monocle, and the reader goes through the glass. Another module draws
// the hedgehog.
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import { isStill, shortTime } from "../../look/index.ts";
import { useRunningModules } from "../../registry/index.ts";
import { Part } from "./part.tsx";

/** So long the reader waits for the hedgehog to appear, in milliseconds. After that the picture opens without it. */
const PATIENCE_MS = 500;

interface MonocleProps {
  /** Whether the picture can be seen. Until then nothing begins. */
  readonly isReady: boolean;
  /** The picture, with a place that fills the nearest positioned element. */
  readonly children: ReactNode;
}

/** "waiting": nothing is seen yet. "through": the scene moves what is seen. "open": it stands there. "appearing": the same, without a scene before it. */
type Stage = "waiting" | "through" | "open" | "appearing";

const FILLS: CSSProperties = { position: "absolute", inset: 0 };

/** Here and not in a style file: those of this module come with the first screen, where nobody looks at a picture. */
const STYLES: Readonly<Record<Stage, CSSProperties>> = {
  waiting: { ...FILLS, visibility: "hidden" },
  // As round as a glass that just holds the whole window. A percent of a circle is one of the diagonal, divided by the root of 2.
  through: { ...FILLS, zIndex: 1, clipPath: "circle(70.72%)", pointerEvents: "none" },
  open: FILLS,
  appearing: FILLS,
};

/**
 * Shows what stands in it once it is ready. The scene comes before that, unless there is no hedgehog in this build, the reader wants
 * less motion, or its drawings do not come in time.
 *
 * @example
 * <Monocle isReady={state === "there"}><div className="reader-picture-box" ref={box} /></Monocle>
 */
export function Monocle({ isReady, children }: MonocleProps): ReactNode {
  const seen = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<Stage>("waiting");
  const [mayMove] = useState(() => !isStill());
  const scenes = useRunningModules().flatMap((of) => {
    const load = "slots" in of ? of.slots["app.monocle"] : undefined;
    return load && mayMove ? [{ of, load }] : [];
  });
  const hasScene = scenes.length > 0;
  useEffect(() => {
    if (!isReady) return undefined;
    const waiting = setTimeout(
      () => {
        setStage((now) => (now === "waiting" ? "appearing" : now));
      },
      hasScene ? PATIENCE_MS : 0,
    );
    return () => {
      clearTimeout(waiting);
    };
  }, [isReady, hasScene]);
  useEffect(() => {
    if (stage !== "appearing" || !mayMove) return;
    seen.current?.animate([{ opacity: 0, transform: "scale(0.94)" }, {}], {
      ...{ duration: shortTime(), easing: "ease-out" },
    });
  }, [stage, mayMove]);
  const given = {
    seen,
    onBegin: () => {
      setStage((now) => (now === "waiting" ? "through" : now));
    },
    onThrough: () => {
      setStage("open");
    },
  };
  return (
    <>
      <div className="monocle-seen" data-stage={stage} style={STYLES[stage]} ref={seen}>
        {children}
      </div>
      {isReady &&
        (stage === "waiting" || stage === "through") &&
        scenes.map(({ of, load }) => (
          <Part {...{ of, load, given }} key={of.id} whileLoading={null} frameNote={() => null} />
        ))}
    </>
  );
}
