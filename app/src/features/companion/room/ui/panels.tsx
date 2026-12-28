// Which words stand over the lower part of the room: those of the arranging, of a place for gifts, or of a thing. One at a time.
import type { ReactNode } from "react";
import { FailureNote } from "../../../../shell/layers/index.ts";
import type { GiftPlace } from "../gift-places.ts";
import { type NearPlace, spotIn } from "../near-place.ts";
import type { NearThing } from "../places.ts";
import { ArrangePanel } from "./arrange-panel.tsx";
import type { NearWords } from "./describe-kit.ts";
import { RoomPanel } from "./room-panel.tsx";
import { SpotPanel, type SpotPanelProps } from "./spot-panel.tsx";

interface PanelsProps extends Omit<SpotPanelProps, "place"> {
  readonly near: NearPlace | undefined;
  /** What a thing of the room says. */
  readonly describe: (thing: NearThing) => NearWords;
  /** What the one thing with a function in a later cabin says. `undefined` in the first one, which has many. */
  readonly fixture: NearWords | undefined;
  /** What the panel for arranging holds besides the chest. */
  readonly whileArranging: ReactNode;
}

/** Draws the panel of what is near, if anything is. */
export function Panels({
  near,
  describe,
  fixture,
  whileArranging,
  ...rest
}: PanelsProps): ReactNode {
  const { gifts, panel, onBack } = rest;
  if (near === undefined) return null;
  if (near === "arrange") {
    return (
      <ArrangePanel gifts={gifts} panel={panel} onBack={onBack}>
        {whileArranging}
      </ArrangePanel>
    );
  }
  if (near === "fixture") {
    return fixture && <RoomPanel words={fixture} panel={panel} onBack={onBack} />;
  }
  const spot: GiftPlace | undefined = spotIn(near);
  if (spot !== undefined) return <SpotPanel place={spot} {...rest} />;
  return (
    <RoomPanel words={describe(near as NearThing)} panel={panel} onBack={onBack}>
      {near === "gift" && gifts.failure && <FailureNote failure={gifts.failure} />}
    </RoomPanel>
  );
}
