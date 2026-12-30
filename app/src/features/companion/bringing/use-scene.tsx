// The picture in which the hedgehog brings a book, for the window of an import and for any other work on a book.
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { type Choice, endScene, sceneNow } from "./choose-scene.ts";
import type { FigureProps } from "./figure.tsx";
import { FishingScene } from "./fishing-scene.tsx";
import { RopeScene } from "./rope-scene.tsx";
import type { Arrival } from "./rope-run.ts";
import type { SceneProps } from "./scene-props.ts";
import { HEIGHT, setStage } from "./stage.ts";
import { useBox } from "./use-box.ts";
import { type Told, usePlay } from "./use-play.ts";

/** The picture, what is played in it, and what there is to say about it now. */
interface PlayedScene {
  readonly choice: Choice;
  readonly told: Told;
  /** As large as the place it stands in. */
  readonly picture: ReactNode;
}

/** Plays a scene, always another one than the last time. `onEnd` and `hurry` are those of `usePlay`. */
export function useScene(
  arrival: Arrival & Pick<SceneProps, "book">,
  figure: FigureProps,
  onEnd: () => void,
  hurry?: number,
): PlayedScene {
  const [choice] = useState(sceneNow);
  const [box, size] = useBox();
  const stage = useMemo(() => size && setStage(choice.kind, size), [choice, size]);
  const scene = useRef<SVGSVGElement>(null);
  const told = usePlay(scene, stage, arrival, onEnd, hurry);
  const { isThere, book } = arrival;
  useEffect(() => {
    if (isThere) return endScene;
    return undefined;
  }, [isThere]);
  const Scene = choice.kind === "rope" ? RopeScene : FishingScene;
  const picture = (
    <div className="bringing-scene" ref={box}>
      {stage && (
        <svg
          ref={scene}
          viewBox={`0 0 ${String(stage.width)} ${String(HEIGHT)}`}
          preserveAspectRatio="xMaxYMid slice" // no bare edge where the window is slimmer or wider than any scene
          aria-hidden="true"
        >
          <Scene {...{ stage, book }} {...figure} />
        </svg>
      )}
    </div>
  );
  return { choice, told, picture };
}
