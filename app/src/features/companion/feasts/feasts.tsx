// The feasts of the hedgehog over the shelf: the goal of the day, and a new level. Their scene is fetched with the first of them.
import { lazy, type ReactNode, Suspense } from "react";
import { createPortal } from "react-dom";
import type { FigureProps } from "../bringing/figure.tsx";
import type { Reached } from "./due-feasts.ts";
import { useFeast } from "./use-feast.ts";

const loadScene = () => import("./feast-scene.tsx");
const FeastScene = lazy(() =>
  loadScene().then(
    (file) => ({ default: file.FeastScene }),
    // Without a connection and never fetched before: the shelf itself says what was reached, and the next start tries again.
    () => ({ default: () => null }),
  ),
);

interface FeastsProps extends Reached, FigureProps {
  /** Whether the hedgehog does something else just now. */
  readonly isWaiting: boolean;
}

/** Shows each once, when it is reached. */
export function Feasts({ level, hasGoal, isWaiting, ...figure }: FeastsProps): ReactNode {
  const [feast, onEnd] = useFeast({ level, hasGoal }, isWaiting);
  if (feast === undefined) return null;
  return createPortal(
    <Suspense>
      <FeastScene key={feast} {...{ feast, level, onEnd }} {...figure} />
    </Suspense>,
    document.body,
  );
}
