// What is told on the ship: the first time what it is and what can become of it, and later that a new cabin was built.
import { type CabinCode, stageOf } from "@app/core/companion";
import { type ReactNode, type RefCallback, useEffect, useRef } from "react";
import { Button } from "../../../../shell/look/index.ts";
import { fillText, useWords } from "../../../../shell/words/index.ts";
import { shipWords } from "../../later-words.ts";
import { useStageName } from "../stage-name.ts";
import { useCabinName } from "../thing-from-sea.ts";
import type { Telling } from "./ship-view.tsx";

/** What is being told. `part` counts from 0. */
export type Tale =
  | { readonly kind: "story"; readonly part: number }
  /** @param cabin - The newest one. @param levelBefore - The level at which the reader saw the ship last. */
  | { readonly kind: "built"; readonly cabin: CabinCode; readonly levelBefore: number };

const PARTS = 3;

/** Returns the next part of the story, or `undefined` after the last one. */
export function goOn(tale: Tale): Tale | undefined {
  return tale.kind === "story" && tale.part + 1 < PARTS
    ? { kind: "story", part: tale.part + 1 }
    : undefined;
}

/** Returns how the ship is shown with it. */
export function tellingOf(tale: Tale | undefined, level: number): Telling {
  if (tale === undefined) return "ship";
  if (tale.kind === "built") return "built";
  if (tale.part + 1 === PARTS) return "dream";
  return stageOf(level) === 1 ? "boat" : "ship";
}

interface ShipStoryProps {
  readonly tale: Tale;
  readonly name: string;
  readonly level: number;
  readonly onNext: () => void;
  readonly panel: RefCallback<HTMLElement>;
}

/** Draws the words, with one button that goes on. */
export function ShipStory({ tale, name, level, onNext, panel }: ShipStoryProps): ReactNode {
  const words = useTaleWords(tale, name, level);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [words.title]);
  return (
    <div ref={panel} className="room-panel ship-card ship-story">
      {/* A new one for each part: it comes in anew. */}
      <div key={words.title} className="ship-story-part">
        <h2 ref={heading} tabIndex={-1}>
          {words.title}
        </h2>
        <p>{words.text}</p>
      </div>
      {tale.kind === "story" && (
        <div className="ship-story-dots" aria-hidden="true">
          {Array.from({ length: PARTS }, (_, part) => (
            <span key={part} data-now={part === tale.part} />
          ))}
        </div>
      )}
      <Button kind="main" onClick={onNext}>
        {words.next}
      </Button>
    </div>
  );
}

function useTaleWords(
  tale: Tale,
  name: string,
  level: number,
): Readonly<Record<"title" | "text" | "next", string>> {
  const say = useWords(shipWords);
  const sayCabin = useCabinName();
  const sayStage = useStageName();
  if (tale.kind === "built") {
    const stage = stageOf(level);
    const hasGrown = stageOf(tale.levelBefore) !== stage;
    return {
      title: fillText(say("built.title"), { cabin: sayCabin(tale.cabin) }),
      text: hasGrown ? fillText(say("built.ship"), { stage: sayStage(stage) }) : say("built.how"),
      next: say("built.enter"),
    };
  }
  const isSmall = stageOf(level) === 1;
  const parts = [
    {
      title: say(isSmall ? "story.1.title" : "story.1.ship"),
      text: say(isSmall ? "story.1.text" : "story.1.grown"),
    },
    { title: say("story.2.title"), text: say("story.2.text") },
    { title: say("story.3.title"), text: say("story.3.text") },
  ];
  const { title, text } = parts[tale.part] ?? { title: "", text: "" };
  return {
    title: fillText(title, { name }),
    text: fillText(text, { name }),
    next: say(tale.part + 1 === PARTS ? "story.go" : "story.on"),
  };
}
