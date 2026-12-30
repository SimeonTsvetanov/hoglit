// The window in which the hedgehog brings a book. It is in nobody's way: a tap beside it puts it away, the book comes all the same, and
// the line on the shelf leads back here.
import { type ReactNode, useEffect, useId } from "react";
import { CloseButton, closeScreen, type PartProps, useFrame } from "../../../shell/layers/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { useCompanion } from "../use-companion.ts";
import { bringingWords } from "../later-words.ts";
import { Caption, PleaseWait } from "./caption.tsx";
import type { FigureProps } from "./figure.tsx";
import { figureOf } from "./figure-of.ts";
import { type ShownArrival, useArrival } from "./use-arrival.ts";
import { useBringingWords } from "./use-bringing-words.ts";
import { useScene } from "./use-scene.tsx";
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

type CardProps = ShownProps & ReturnType<typeof useFrame<HTMLElement>>;

function Card({ arrival, figure, first, close }: CardProps): ReactNode {
  const say = useWords(bringingWords);
  const titleId = useId();
  const { choice, told, picture } = useScene(arrival, figure, close);
  const { count } = arrival;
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
      {picture}
      <PleaseWait {...told} text={say(count > 1 ? "wait.more" : "wait.one")} />
      <div className="bringing-close">
        <CloseButton onClick={close} />
      </div>
      <Caption {...{ choice }} {...told} {...arrival} />
    </section>
  );
}
