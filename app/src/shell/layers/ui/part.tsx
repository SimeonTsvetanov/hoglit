// Draws a part of a module: hands over the context, and keeps its failure in its own place.
import { Component, createElement, type ReactNode, useRef, useState } from "react";
import { Button } from "../../look/index.ts";
import { useRegistry } from "../../registry/index.ts";
import { useWords } from "../../words/index.ts";
import type {
  FirstRunSignInProps,
  FirstRunStepProps,
  SeekerProps,
  WayThroughGlass,
  WorkOnBook,
} from "../feature.ts";
import { type PartToDraw, usePartComponent } from "../use-part-component.ts";
import { layersWords } from "../words.ts";
import { FailureNote } from "./failure-note.tsx";

/** What a part gets besides its context. Only the parts of the first run, the seeker, the monocle and the picture of a work get something. */
interface Given {
  readonly given?:
    | Omit<FirstRunStepProps, "context">
    | Omit<FirstRunSignInProps, "context">
    | Omit<SeekerProps, "context">
    | WorkOnBook
    | WayThroughGlass
    | undefined;
}

/** What stands in the place of the part while there is none. The usual is right for everything but a whole screen. */
interface StandIns {
  readonly whileLoading?: ReactNode;
  /** Puts the note of a failure into a frame. */
  readonly frameNote?: (note: ReactNode) => ReactNode;
}

function LoadedPart({
  of,
  load,
  given,
  whileLoading,
}: PartToDraw & Given & Pick<StandIns, "whileLoading">): ReactNode {
  const component = usePartComponent({ of, load });
  const context = useRegistry().contextOf(of.id);
  // Not as JSX: the rule of hooks cannot know that a component found while drawing is the same one each time.
  return component === undefined ? whileLoading : createElement(component, { ...given, context });
}

interface BoundaryProps {
  readonly instead: ReactNode;
  readonly children: ReactNode;
}

/** Catches what a part throws. React tells it only to a class, and writes the cause to the console by itself. */
class PartBoundary extends Component<BoundaryProps, { readonly hasFailed: boolean }> {
  override state = { hasFailed: false };
  static getDerivedStateFromError(): { readonly hasFailed: boolean } {
    return { hasFailed: true };
  }
  override render(): ReactNode {
    return this.state.hasFailed ? this.props.instead : this.props.children;
  }
}

/**
 * Draws a part of a module once it has loaded. When it fails, a note with "Try again" takes its place; the rest of the
 * app stays as it was.
 *
 * @example
 * // Every section of Settings.
 * listSections(modules).map(({ of, load }) => <Part key={of.id} of={of} load={load} />);
 */
export function Part({
  of,
  load,
  given,
  whileLoading = <div aria-busy="true" />,
  frameNote = (note) => note,
}: PartToDraw & Given & StandIns): ReactNode {
  const say = useWords(layersWords);
  const place = useRef<HTMLDivElement>(null);
  const [attempt, setAttempt] = useState(0);
  const tryAgain = (): void => {
    // The button is about to disappear. The place of the part stays, so the focus waits there and is not lost.
    place.current?.focus();
    setAttempt(attempt + 1);
  };
  const note = (
    <FailureNote failure={{ code: "PART_NOT_SHOWN" }}>
      <Button onClick={tryAgain}>{say("tryAgain")}</Button>
    </FailureNote>
  );
  return (
    <div className="part" data-part={of.id} ref={place} tabIndex={-1}>
      {/* A new key draws the part anew: for another attempt, and when a module goes on or off that has the same screen. */}
      <PartBoundary key={`${of.id} ${String(attempt)}`} instead={frameNote(note)}>
        <LoadedPart of={of} load={load} given={given} whileLoading={whileLoading} />
      </PartBoundary>
    </div>
  );
}
