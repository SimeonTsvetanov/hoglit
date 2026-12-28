// The window in which the hedgehog brings a book. It is in nobody's way: a tap beside it puts it away, the book comes all the same, and
// the line on the shelf leads back here.
import { ageOf, growthOf, levelOf } from "@app/core/companion";
import { type ReactNode, useEffect, useId, useMemo, useRef, useState } from "react";
import { CloseButton, closeScreen, type PartProps, useFrame } from "../../../shell/layers/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { type CompanionView } from "../companion-store.ts";
import { useCompanion } from "../use-companion.ts";
import { useBringingWords } from "./use-bringing-words.ts";
import { bringingWords } from "../words.ts";
import { Caption, PleaseWait } from "./caption.tsx";
import { endScene, sceneNow } from "./choose-scene.ts";
import type { FigureProps } from "./figure.tsx";
import { FishingScene } from "./fishing-scene.tsx";
import { RopeScene } from "./rope-scene.tsx";
import { HEIGHT, setStage } from "./stage.ts";
import { type ShownArrival, useArrival } from "./use-arrival.ts";
import { useBox } from "./use-box.ts";
import { usePlay } from "./use-play.ts";
import "./bringing.css";

/** Shows the books that are on their way. Without any, as after a reload, it closes at once. */
export function BringingWindow({ context }: PartProps): ReactNode {
  const areWordsThere = useBringingWords();
  const arrival = useArrival();
  const view = useCompanion(context);
  const isEmpty = arrival === undefined;
  useEffect(() => {
    if (isEmpty) closeScreen("alert.bringing");
  }, [isEmpty]);
  if (arrival === undefined || !areWordsThere || view.state === "reading") return null;
  return <Shown arrival={arrival} figure={figureOf(view)} />;
}

interface ShownProps {
  readonly arrival: ShownArrival;
  readonly figure: FigureProps;
}

function Shown(shown: ShownProps): ReactNode {
  const { first, close } = useFrame<HTMLElement>(true);
  return (
    <div className="bringing">
      {/* Only for a finger: a key and a screen reader have the button. */}
      <div className="bringing-beside" aria-hidden="true" onClick={close} />
      <Card {...shown} {...{ first, close }} />
    </div>
  );
}

/** When the storage cannot tell its age, it is the little one. */
function figureOf(view: CompanionView): FigureProps {
  if (view.state !== "read") return { age: "baby", chosen: {} };
  const { sessions, earlierGrowth } = view.records;
  return { age: ageOf(levelOf(growthOf(sessions, earlierGrowth))), chosen: view.outfit };
}

type CardProps = ShownProps & ReturnType<typeof useFrame<HTMLElement>>;

function Card({ arrival, figure, first, close }: CardProps): ReactNode {
  const say = useWords(bringingWords);
  const titleId = useId();
  const [choice] = useState(sceneNow);
  const [box, size] = useBox();
  const stage = useMemo(() => size && setStage(choice.kind, size), [choice, size]);
  const scene = useRef<SVGSVGElement>(null);
  const told = usePlay(scene, stage, arrival, close);
  const { isThere, book } = arrival;
  useEffect(() => {
    if (isThere) return endScene;
    return undefined;
  }, [isThere]);
  const Scene = choice.kind === "rope" ? RopeScene : FishingScene;
  return (
    <section
      className="bringing-card"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      tabIndex={-1}
      ref={first}
    >
      <h1 id={titleId} className="bringing-name">
        {say("window")}
      </h1>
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
      <PleaseWait {...told} {...arrival} />
      <div className="bringing-close">
        <CloseButton onClick={close} />
      </div>
      <Caption {...{ choice }} {...told} {...arrival} />
    </section>
  );
}
