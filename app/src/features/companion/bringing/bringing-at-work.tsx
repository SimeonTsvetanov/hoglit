// The hedgehog that brings a book while another feature works on it, such as the converter. It fills the place that it gets.
import { type ReactNode, useEffect, useEffectEvent } from "react";
import type { WorkSceneProps } from "../../../shell/layers/index.ts";
import { useCompanion } from "../use-companion.ts";
import { Caption, PleaseWait } from "./caption.tsx";
import type { FigureProps } from "./figure.tsx";
import { figureOf } from "./figure-of.ts";
import { useBringingWords } from "./use-bringing-words.ts";
import { useScene } from "./use-scene.tsx";
import "./bringing.css";

/** Most work is done before the hedgehog has pulled once: nobody shall wait long for the picture alone. */
const HURRY = 1.8;

/** Draws it as soon as it is known how old the hedgehog is. */
export function BringingAtWork({ context, ...work }: WorkSceneProps): ReactNode {
  const areWordsThere = useBringingWords();
  const view = useCompanion(context);
  if (!areWordsThere || view.state === "reading") return null;
  return <AtWork {...work} figure={figureOf(view)} />;
}

type AtWorkProps = Omit<WorkSceneProps, "context"> & { readonly figure: FigureProps };

function AtWork({ part, isDone, book, askToWait, onShown, figure }: AtWorkProps): ReactNode {
  // It stays with its book until whoever shows it takes it away.
  const { choice, told, picture } = useScene(
    { part, isThere: isDone, book },
    figure,
    () => undefined,
    HURRY,
  );
  const tellShown = useEffectEvent(onShown);
  const isThere = told.moment === "there";
  useEffect(() => {
    if (isThere) tellShown();
  }, [isThere]);
  return (
    <div className="bringing-work">
      {picture}
      <PleaseWait {...told} text={askToWait} />
      <Caption {...{ choice }} {...told} number={1} count={1} />
    </div>
  );
}
