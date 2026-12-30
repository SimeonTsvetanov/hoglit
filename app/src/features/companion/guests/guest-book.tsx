// The guest book of the room: everybody who has been here, the shapes of the others, and when the next one comes.
import type { ReactNode } from "react";
import { FailureNote, type PartProps, Sheet } from "../../../shell/layers/index.ts";
import { fillText, useSayCount, useWords } from "../../../shell/words/index.ts";
import { TileGrid } from "../ui/tile-grid.tsx";
import { useCompanion } from "../use-companion.ts";
import { useRoomWords } from "../use-later-texts.ts";
import { roomWords } from "../later-words.ts";
import { GuestIcon } from "./guest-icon.tsx";
import { type GuestList, guestListOf } from "./guest-list.ts";
import { GUEST_TEXTS } from "./guest-names.ts";
import "./guest-book.css";

/** Opens the book once its texts are there. */
export function GuestBook({ context }: PartProps): ReactNode {
  return useRoomWords() && <OpenBook context={context} />;
}

function OpenBook({ context }: PartProps): ReactNode {
  const say = useWords(roomWords);
  const view = useCompanion(context);
  if (view.state === "reading") return null; // for a moment: an empty book would look like a loss
  return (
    <Sheet title={say("guests.title")} isTall isToRead>
      {view.failure && <FailureNote failure={view.failure} />}
      {view.state === "read" && <Pages guests={guestListOf(view.records)} />}
    </Sheet>
  );
}

function Pages({ guests: { all, met, until } }: { readonly guests: GuestList }): ReactNode {
  const say = useWords(roomWords);
  const sayCount = useSayCount(roomWords);
  const tiles = all.map(({ code, times }) => {
    const { name, story } = GUEST_TEXTS[code];
    const hasCome = times > 0;
    const count = String(times);
    return {
      code,
      picture: <GuestIcon of={code} hasCome={hasCome} />,
      isFound: hasCome,
      name: say(hasCome ? name : "guests.notYet"),
      story: hasCome ? say(story) : undefined,
      often:
        times > 1
          ? {
              written: fillText(say("guests.often"), { count }),
              said: fillText(say("guests.times"), { name: say(name), count }),
            }
          : undefined,
    };
  });
  return (
    <div className="guest-book">
      <strong>
        {fillText(say("guests.count"), { met: String(met), all: String(all.length) })}
      </strong>
      <p>{sayCount("guests.next", until)}</p>
      <TileGrid tiles={tiles} isWide />
    </div>
  );
}
