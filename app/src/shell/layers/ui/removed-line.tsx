// What stands in the place of something that was just removed: it can come back for a few seconds, then the line passes.
import type { Failure } from "@app/core/contracts";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Button } from "../../look/index.ts";
import { useWords } from "../../words/index.ts";
import { layersWords } from "../words.ts";
import { usePassingNote } from "../passing-note.ts";
import { FailureNote } from "./failure-note.tsx";

interface RemovedLineProps {
  readonly onUndo: () => Promise<Failure | undefined>;
  /** The line has passed: whoever drew it forgets what was removed and draws the line no longer, or closes its place. */
  readonly onGone: () => void;
}

/** Finds where the focus goes when a line passes: to the line after or before it in its list, or else to the heading of the screen. */
function nextTo(line: Element): HTMLElement | null {
  const entry = line.closest("li");
  for (const near of [entry?.nextElementSibling, entry?.previousElementSibling]) {
    const held = near?.querySelector<HTMLElement>("button, a[href]");
    if (held) return held;
  }
  return line.closest("[data-screen]")?.querySelector<HTMLElement>("h1[tabindex]") ?? null;
}

/**
 * Draws "Removed" with "Undo", in the place of a line of a list. It passes after a few seconds, or with a touch anywhere else
 * (`usePassingNote`). Once "Undo" is pressed it stays: until the thing is back, or with what stood in the way of that.
 *
 * @example
 * {removed.has(id) ? <RemovedLine onUndo={() => store.undo(id)} onGone={() => store.forgetRemoved(id)} /> : <Entry … />}
 */
export function RemovedLine({ onUndo, onGone }: RemovedLineProps): ReactNode {
  const say = useWords(layersWords);
  const [failure, setFailure] = useState<Failure>();
  const [isAsked, setIsAsked] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const line = usePassingNote<HTMLDivElement>(
    () => {
      const here = line.current;
      if (here?.contains(document.activeElement) === true) {
        nextTo(here)?.focus({ preventScroll: true });
      }
      onGone();
    },
    undefined,
    isAsked,
  );
  useEffect(() => {
    // The button that was pressed has gone with its note.
    if (document.activeElement === document.body) button.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div ref={line} className="removed-line">
      {failure && <FailureNote failure={failure} />}
      <p role="status">{say("removed")}</p>
      <Button
        ref={button}
        onClick={() => {
          setIsAsked(true);
          void onUndo().then(setFailure);
        }}
      >
        {say("undo")}
      </Button>
    </div>
  );
}
