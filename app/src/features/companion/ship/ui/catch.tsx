// The reader pulls a piece of furniture out of the sea: a dark shape rises with a splash, and turns into what it is.
import type { FurnitureCode } from "@app/core/companion";
import { type ReactNode, useEffect, useRef } from "react";
import { Button } from "../../../../shell/look/index.ts";
import { fillText, useWords } from "../../../../shell/words/index.ts";
import { drawingOfFurniture, isLowerThanWide } from "../pictures.ts";
import { placeBy } from "../../room/ui/place-by.ts";
import { SHIP_COLOURS } from "../ship-colours.ts";
import { shipWords } from "../../later-words.ts";
import { useFurnitureName, useSaySet } from "../thing-from-sea.ts";
import "./catch.css";

/** The ways of the drops, in per cent of the picture. */
const DROPS = [
  [-46, -52],
  [-30, -74],
  [-12, -88],
  [10, -92],
  [28, -78],
  [45, -56],
  [-58, -26],
  [57, -30],
] as const;

interface CatchProps {
  readonly code: FurnitureCode;
  /** Goes to the cabin that suits it. Missing while no open cabin has a place for it. */
  readonly onPlace: (() => void) | undefined;
  readonly onChest: () => void;
  /** How many more bite, and what lays all of them into the chest at once. */
  readonly more: number;
  readonly onAll: () => void;
}

/** Draws it over the whole page. The words are there from the beginning for a screen reader. */
export function Catch({ code, onPlace, onChest, more, onAll }: CatchProps): ReactNode {
  const say = useWords(shipWords);
  const sayName = useFurnitureName();
  const saySet = useSaySet();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div
      ref={placeBy(SHIP_COLOURS)}
      className="ship-catch"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ship-catch-name"
    >
      <div className="ship-catch-scene" aria-hidden="true">
        <span className="ship-catch-glow" />
        {DROPS.map(([x, y]) => (
          <span
            key={x}
            ref={(drop) => {
              drop?.style.setProperty("--ship-drop-x", `${String(x)}cqi`);
              drop?.style.setProperty("--ship-drop-y", `${String(y)}cqi`);
            }}
            className="ship-catch-drop"
          />
        ))}
        {/* The box rises, with the drawing in it: a phone moves a box by itself, and a drawing it draws anew in every frame. */}
        <span className="ship-catch-piece">
          <svg viewBox={isLowerThanWide(code) ? "-10 -45 232 212" : "0 0 124 124"}>
            <use
              href={drawingOfFurniture(code)}
              width={isLowerThanWide(code) ? 212 : 124}
              height={isLowerThanWide(code) ? 122 : 124}
            />
          </svg>
        </span>
        <span className="ship-catch-water" />
      </div>
      <div className="ship-catch-words">
        <h2 id="ship-catch-name" ref={heading} tabIndex={-1}>
          {sayName(code)}
        </h2>
        <p>{saySet(code)}</p>
        {onPlace === undefined && <p>{say("catch.lying")}</p>}
        {onPlace && (
          <Button kind="main" onClick={onPlace}>
            {say("catch.place")}
          </Button>
        )}
        <Button onClick={onChest}>{say("catch.chest")}</Button>
        {more > 1 && (
          <Button onClick={onAll}>{fillText(say("catch.all"), { count: String(more) })}</Button>
        )}
      </div>
    </div>
  );
}
