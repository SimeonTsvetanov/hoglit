// Which hedgehog brings the book: as old and dressed as in its room.
import { ageOf, growthOf, levelOf } from "@app/core/companion";
import type { CompanionView } from "../companion-store.ts";
import type { FigureProps } from "./figure.tsx";

/** Returns it. When the storage cannot tell its age, it is the little one. */
export function figureOf(view: CompanionView): FigureProps {
  if (view.state !== "read") return { age: "baby", chosen: {} };
  const { sessions, earlierGrowth } = view.records;
  return { age: ageOf(levelOf(growthOf(sessions, earlierGrowth))), chosen: view.outfit };
}
