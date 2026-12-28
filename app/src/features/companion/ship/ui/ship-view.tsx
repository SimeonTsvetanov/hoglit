// The whole ship on the sea, seen from the side: its open cabins can be looked into, the others are still closed doors or a dream.
import { type CabinCode, CABINS, type ShipStage, stageOf } from "@app/core/companion";
import type { ReactNode } from "react";
import type { Placing } from "../../room/camera.ts";
import { ROOM_COLOURS } from "../../room/room-colours.ts";
import type { RoomLight } from "../../room/room-light.ts";
import { Shade } from "../../room/ui/drawings/shade.tsx";
import { placeBy } from "../../room/ui/place-by.ts";
import { type FigureProps, HedgehogFigure } from "../../ui/hedgehog.tsx";
import { SHIP } from "../pictures.ts";
import { isInHull, SHIP_SHEET, tileOf, WATER_AT } from "../ship-map.ts";
import { Sea } from "./sea.tsx";
import { ShipButtons, type ShipButtonsProps } from "./ship-buttons.tsx";

const SHEET = [SHIP_SHEET.x, SHIP_SHEET.y, SHIP_SHEET.width, SHIP_SHEET.height].join(" ");
/** The hedgehog in its cabin: so high of the 100 that the cabin has, on its floor. */
const HEDGEHOG = { height: 60, width: 48.5, floor: 92 };

/** What is told with the ship: nothing, how large it will be one day, or that it has just grown. */
export type Telling = "ship" | "boat" | "dream" | "built";

interface ShipViewProps extends ShipButtonsProps {
  readonly placing: Placing;
  readonly light: RoomLight;
  readonly telling: Telling;
  /** The level at which the reader has seen the ship last. Only while it is told that it has grown. */
  readonly levelBefore: number;
  readonly figure: FigureProps;
  /** The cabin in which the hedgehog is. */
  readonly hedgehogIn: CabinCode;
}

/** Draws it. The sky behind it is drawn by the screen, and stays. */
export function ShipView(props: ShipViewProps): ReactNode {
  const { placing, light, telling, level, levelBefore, figure, hedgehogIn } = props;
  const stage = stageOf(level);
  const { x, y, scale } = placing;
  const hasGrown = telling === "built" && stageOf(levelBefore) !== stage;
  return (
    <div
      ref={placeBy({
        "--room-x": `${String(x)}px`,
        "--room-y": `${String(y)}px`,
        "--room-scale": scale,
        "--room-seen": scale,
        "--room-light": ROOM_COLOURS.light,
        "--room-glow": ROOM_COLOURS.goldLight,
        "--room-shade": ROOM_COLOURS.shade,
        "--room-ink": ROOM_COLOURS.ink,
      })}
      className="ship-camera"
      data-scenery
      data-telling={telling}
    >
      <Sea water={WATER_AT[stage]} light={light} isBehind />
      <svg className="ship-drawing" viewBox={SHEET} aria-hidden="true">
        {stage < 5 && <use className="ship-dream" href={`${SHIP}#dream`} {...SHIP_SHEET} />}
        {hasGrown && (
          <g className="ship-before">
            <Ship level={levelBefore} stage={stageOf(levelBefore)} light={light} built={[]} />
          </g>
        )}
        <g className={hasGrown ? "ship-grown" : "ship-now"}>
          <Ship
            level={level}
            stage={stage}
            light={light}
            built={
              telling === "built" ? CABINS.filter((cabin) => cabin.fromLevel > levelBefore) : []
            }
          />
          <InCabin cabin={hedgehogIn} figure={figure} light={light} />
        </g>
        {telling === "dream" && (
          <g className="ship-wish">
            <Ship level={100} stage={5} light={light} built={[]} />
          </g>
        )}
      </svg>
      <Sea water={telling === "dream" ? WATER_AT[5] : WATER_AT[stage]} light={light} />
      <ShipButtons {...props} />
    </div>
  );
}

interface DrawnShipProps {
  readonly level: number;
  readonly stage: ShipStage;
  readonly light: Pick<RoomLight, "darkness">;
  /** The cabins whose doors open now. */
  readonly built: readonly { readonly code: CabinCode }[];
}

function Ship({ level, stage, light: { darkness }, built }: DrawnShipProps): ReactNode {
  const isOpen = (cabin: (typeof CABINS)[number]): boolean => cabin.fromLevel <= level;
  const isNew = (code: CabinCode): boolean => built.some((cabin) => cabin.code === code);
  const inHull = CABINS.filter(({ code }) => isInHull(code, stage));
  return (
    <>
      <Shade darkness={darkness}>
        <use href={`${SHIP}#ship-${String(stage)}`} {...SHIP_SHEET} />
      </Shade>
      {/* There is light in the cabins. */}
      <Shade darkness={darkness * 0.3}>
        {CABINS.filter(isOpen).map(({ code }) => (
          <use key={code} href={`${SHIP}#tile-${code}`} {...tileOf(code)} />
        ))}
      </Shade>
      <Shade darkness={darkness}>
        {inHull
          .filter((cabin) => !isOpen(cabin) || isNew(cabin.code))
          .map(({ code }) => (
            <use
              key={code}
              className={isNew(code) ? "ship-door ship-door--opens" : "ship-door"}
              href={`${SHIP}#tile-shut`}
              {...tileOf(code)}
            />
          ))}
        {stage > 3 && <use href={`${SHIP}#front-${String(stage)}`} {...SHIP_SHEET} />}
      </Shade>
    </>
  );
}

interface InCabinProps {
  readonly cabin: CabinCode;
  readonly figure: FigureProps;
  readonly light: Pick<RoomLight, "darkness">;
}

function InCabin({ cabin, figure, light }: InCabinProps): ReactNode {
  const { x, y, width } = tileOf(cabin);
  const isUpThere = cabin === "lookout";
  return (
    <Shade darkness={light.darkness * 0.3}>
      <svg
        viewBox="0 0 304 376"
        x={x + (width - HEDGEHOG.width) / 2 - (isUpThere ? 14 : 0)}
        y={y + (isUpThere ? 56 : HEDGEHOG.floor) - HEDGEHOG.height}
        width={HEDGEHOG.width}
        height={HEDGEHOG.height}
        overflow="visible"
      >
        <HedgehogFigure {...figure} />
      </svg>
    </Shade>
  );
}
