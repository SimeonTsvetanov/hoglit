// The paints of a cabin: a dot for each one that the rewards for hours have brought, for the wood and for the cloth.
import {
  CABIN_COLOURS,
  type CabinCode,
  type CabinColours,
  type PaintCode,
  type PaintMaterial,
  PAINTS,
  paintsOf,
} from "@app/core/companion";
import type { ModuleContext } from "@app/core/contracts";
import { saveChoice } from "@app/platform/storage";
import type { ReactNode } from "react";
import { useWords } from "../../../../shell/words/index.ts";
import { type MedalCode, rewardIn } from "../../medal-codes.ts";
import { tellCompanions } from "../../tell-companions.ts";
import { storageOf } from "../../tour/kept-by.ts";
import { shipWords } from "../../later-words.ts";
import { shadesOf } from "../cabin-looks.ts";
import { usePaintName } from "../thing-from-sea.ts";

const MATERIALS: readonly PaintMaterial[] = ["wood", "cloth"];

interface PaintsProps {
  readonly context: ModuleContext;
  readonly cabin: CabinCode;
  readonly colours: CabinColours | undefined;
  /** The rewards that were earned. */
  readonly medals: readonly MedalCode[];
}

/** Draws the dots. Nothing before the first paint is there. */
export function Paints({ context, cabin, colours = {}, medals }: PaintsProps): ReactNode {
  const say = useWords(shipWords);
  const own = paintsOf(new Set(medals.flatMap((medal) => rewardIn(medal) ?? [])));
  if (own.length === 0) return null;
  const choose = (material: PaintMaterial, paint: PaintCode | undefined): void => {
    void saveChoice(storageOf(context), {
      kind: CABIN_COLOURS,
      id: cabin,
      fields: () => ({ ...colours, [material]: paint }),
    }).then(tellCompanions);
  };
  return (
    <div className="ship-paints" role="group" aria-label={say("paint.title")}>
      {MATERIALS.map((material) => (
        <PaintRow
          key={material}
          material={material}
          chosen={colours[material]}
          own={own}
          onChoose={(paint) => {
            choose(material, paint);
          }}
        />
      ))}
    </div>
  );
}

interface PaintRowProps {
  readonly material: PaintMaterial;
  readonly chosen: string | undefined;
  readonly own: readonly PaintCode[];
  readonly onChoose: (paint: PaintCode | undefined) => void;
}

function PaintRow({ material, chosen, own, onChoose }: PaintRowProps): ReactNode {
  const say = useWords(shipWords);
  const sayPaint = usePaintName();
  const paints = PAINTS.filter((paint) => paint.material === material && own.includes(paint.code));
  if (paints.length === 0) return null;
  return (
    <div className="ship-paint-row">
      <span>{say(`paint.${material}`)}</span>
      {[undefined, ...paints.map(({ code }) => code)].map((code) => (
        <button
          key={code ?? "none"}
          ref={(dot) => {
            dot?.style.setProperty("--ship-paint", shadesOf(code)?.[1] ?? "transparent");
          }}
          type="button"
          className="ship-paint"
          data-paint={code ?? "none"}
          aria-label={code === undefined ? say("paint.none") : sayPaint(code)}
          aria-pressed={code === chosen}
          onClick={() => {
            onChoose(code);
          }}
        />
      ))}
    </div>
  );
}

/** Returns the ref that paints everything inside of an element. */
export function paintedBy(
  colours: CabinColours | undefined,
): (element: HTMLElement | null) => void {
  return (element) => {
    for (const [name, paint] of [
      ["w", colours?.wood],
      ["c", colours?.cloth],
    ] as const) {
      const shades = shadesOf(paint);
      for (const index of [0, 1, 2]) {
        const property = `--${name}${String(index + 1)}`;
        const shade = shades?.[index];
        if (shade === undefined) element?.style.removeProperty(property);
        else element?.style.setProperty(property, shade);
      }
    }
  };
}
