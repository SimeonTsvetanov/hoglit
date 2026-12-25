// The hedgehog on the water below the months: another module draws it there, in the slot `stats.companion`.
import { ageOf } from "@app/core/companion";
import type { ReactNode } from "react";
import type { PartProps } from "../../../shell/layers/index.ts";
import { growthNow } from "../next-step.ts";
import { HedgehogScene } from "../ui/hedgehog-scene.tsx";
import { useCompanion } from "../use-companion.ts";
import "./afloat.css";

/** Draws the hedgehog in its age. Nothing while the storage cannot tell it. */
export function Afloat({ context }: PartProps): ReactNode {
  const view = useCompanion(context);
  if (view.state !== "read") return null;
  return (
    <div className="companion-afloat">
      <HedgehogScene age={ageOf(growthNow(view.records).level)} chosen={view.outfit} />
    </div>
  );
}
