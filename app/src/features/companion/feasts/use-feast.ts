// Says when the hedgehog celebrates: as soon as the shelf is to be seen again, and nothing else moves over it.
import { useEffect, useState } from "react";
import { useIsTop } from "../../../shell/layers/index.ts";
import { isCoverOnWay } from "../../../shell/motion/index.ts";
import { type Feast, feastsBetween, type Reached } from "./due-feasts.ts";

/** So often it looks whether the book is back in its place. */
const LOOK_MS = 250;

/**
 * Returns what is celebrated now, one after the other, and the function that ends it.
 *
 * It knows only what has changed since the shelf is there. An app that was closed over a book does not make up for it: the heart
 * is full all the same, and the gift waits.
 *
 * @param isWaiting - Whether the hedgehog does something else just now.
 */
export function useFeast(
  now: Reached,
  isWaiting: boolean,
): readonly [feast: Feast | undefined, onEnd: () => void] {
  const isTop = useIsTop();
  const [before, setBefore] = useState(now);
  const [due, setDue] = useState<readonly Feast[]>([]);
  const [isShown, setIsShown] = useState(false);
  if (before.level !== now.level || before.hasGoal !== now.hasGoal) {
    setBefore(now);
    setDue([...due, ...feastsBetween(before, now)]);
  }
  const waits = due.length > 0 && isTop && !isShown && !isWaiting;
  useEffect(() => {
    if (!waits) return undefined;
    const looking = setInterval(() => {
      if (document.visibilityState === "visible" && !isCoverOnWay()) setIsShown(true);
    }, LOOK_MS);
    return () => {
      clearInterval(looking);
    };
  }, [waits]);
  return [
    isShown ? due[0] : undefined,
    () => {
      setIsShown(false);
      setDue(([, ...later]) => later);
    },
  ];
}
