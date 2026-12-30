// What only a screen reader is told: that the hedgehog likes to be petted, and where a thing is now.
import type { ReactNode } from "react";
import { fillText, useWords } from "../../../../shell/words/index.ts";
import { type NearPlace, spotIn } from "../../room/near-place.ts";
import { usePlaceName } from "../../room/ui/place-names.ts";
import type { Gifts } from "../../room/ui/use-gifts.ts";
import { useThingName } from "../../thing-names.ts";
import { roomWords } from "../../later-words.ts";

interface WhatIsToldProps {
  readonly near: NearPlace | undefined;
  readonly gifts: Gifts;
  readonly pets: number;
}

/** Writes it where nobody sees it. */
export function WhatIsTold({ near, gifts, pets }: WhatIsToldProps): ReactNode {
  const say = useWords(roomWords);
  return (
    <p className="room-told" role="status">
      {pets > 0 && near === undefined && say("room.pet.likes")}
      {(near === "arrange" || spotIn(near)) && <WhatWasPut gifts={gifts} />}
    </p>
  );
}

/** Tells a screen reader what the eye sees: the thing, and where it is now. */
function WhatWasPut({ gifts: { hand, lastPut } }: { readonly gifts: Gifts }): ReactNode {
  const say = useWords(roomWords);
  const sayThing = useThingName();
  const sayPlace = usePlaceName();
  if (hand !== undefined || lastPut === undefined) return null;
  const { code, place } = lastPut;
  const where = place === undefined ? say("arrange.chest") : sayPlace(place);
  return fillText(say("place.holds"), { place: where, thing: sayThing(code) });
}
