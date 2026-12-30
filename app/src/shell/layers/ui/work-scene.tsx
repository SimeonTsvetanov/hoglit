// The hedgehog that brings a book while the app works on it. Another module draws it.
import { type ReactNode, useEffect, useEffectEvent } from "react";
import { useRunningModules } from "../../registry/index.ts";
import type { WorkOnBook } from "../feature.ts";
import { Part } from "./part.tsx";

/** After the work so many milliseconds the reader gets on in any case, also when the picture did not load. */
const LONGEST_END_MS = 6000;

/**
 * Draws it as large as the element around it. In a build without the hedgehog it draws nothing, and `onShown` is called as soon
 * as the work is done.
 *
 * @example
 * <WorkScene part={part} isDone={isDone} book={book} askToWait={say("wait")} onShown={showResult} />
 */
export function WorkScene(work: WorkOnBook): ReactNode {
  const scenes = useRunningModules().flatMap((of) => {
    const load = "slots" in of ? of.slots["app.work"] : undefined;
    return load ? [{ of, load }] : [];
  });
  const hasScene = scenes.length > 0;
  const { isDone } = work;
  const end = useEffectEvent(work.onShown);
  useEffect(() => {
    if (!isDone) return;
    const waiting = setTimeout(end, hasScene ? LONGEST_END_MS : 0);
    return () => {
      clearTimeout(waiting);
    };
  }, [isDone, hasScene]);
  return scenes.map(({ of, load }) => (
    <Part key={of.id} of={of} load={load} given={work} whileLoading={null} frameNote={() => null} />
  ));
}
