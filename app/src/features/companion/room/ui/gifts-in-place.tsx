// The gifts and the rewards where the reader has put them. Each layer of the room draws its own, over what is there already and in the same
// evening: a gift on the desk lies behind the hedgehog, one on the floor before it.
import type { ReactNode } from "react";
import type { ThingCode } from "../../thing-codes.ts";
import type { Arrangement } from "../arrangement.ts";
import { type GiftPlace, spotOf } from "../gift-places.ts";
import { type GarlandPictures, GARLANDS, isGarland } from "../pictures.ts";
import type { Box } from "../places.ts";
import type { RoomLight } from "../room-light.ts";
import { shines } from "../../ui/gift.tsx";
import { Thing } from "../../ui/thing.tsx";
import { Picture } from "./drawings/picture.tsx";
import { Shade } from "./drawings/shade.tsx";

/** What a layer has to know to draw the gifts on it. */
export interface GiftsProps {
  readonly placed: Arrangement["placed"];
  readonly light: Pick<RoomLight, "darkness" | "lamps">;
}

interface GiftsInPlaceProps extends GiftsProps {
  /** The places of this layer. */
  readonly places: readonly GiftPlace[];
  /** Whether it is drawn as it is while the wall behind it faces the reader. */
  readonly isTurned?: boolean;
}

interface InPlace {
  readonly code: ThingCode;
  readonly place: GiftPlace;
  readonly box: Box;
}

/** Draws the gifts that are at these places. */
export function GiftsInPlace({
  placed,
  places,
  light: { darkness, lamps },
  isTurned = false,
}: GiftsInPlaceProps): ReactNode {
  const gifts = places.flatMap((place) => {
    const code = placed.get(place);
    return code === undefined ? [] : [{ code, place, box: boxOf(place, isTurned) }];
  });
  const draw = ({ code, place, box }: InPlace): ReactNode => (
    <g key={code} className="room-put" data-put={code} data-at={place}>
      {spotOf(place).isMirrored ? (
        <g transform={`matrix(-1 0 0 1 ${String(2 * box.x + box.width)} 0)`}>
          <Thing of={code} box={box} lamps={lamps} />
        </g>
      ) : (
        <Thing of={code} box={box} lamps={lamps} />
      )}
    </g>
  );
  const { lamp = [], plain = [] } = Object.groupBy(gifts, ({ code }) =>
    shines(code) ? "lamp" : "plain",
  );
  return (
    <>
      {plain.length > 0 && <Shade darkness={darkness}>{plain.map(draw)}</Shade>}
      {/* A lamp lights itself. */}
      {lamp.length > 0 && <Shade darkness={darkness * 0.3}>{lamp.map(draw)}</Shade>}
    </>
  );
}

function boxOf(place: GiftPlace, isTurned: boolean): Box {
  const { box, onTurnedWall } = spotOf(place);
  return isTurned && onTurnedWall ? onTurnedWall : box;
}

/** Draws the garland along the ceiling, with its light when it has one. */
export function Garland({
  placed,
  light: { lamps },
  place = "garland",
}: GiftsProps & { readonly place?: GiftPlace }): ReactNode {
  const code = placed.get(place);
  if (code === undefined || !isGarland(code)) return null;
  const { picture, lit }: GarlandPictures = GARLANDS[code];
  return (
    <g className="room-put" data-put={code} data-at={place}>
      <Picture of={picture} />
      {lit && (
        <g opacity={lamps}>
          <Picture of={lit} />
        </g>
      )}
    </g>
  );
}
