// The panel while the room is being arranged: what is in the hand, the chest with the gifts and the rewards that are nowhere, and
// the next gift.
import type { ReactNode, RefCallback } from "react";
import { FailureNote } from "../../../../shell/layers/index.ts";
import { fillText, useWords } from "../../../../shell/words/index.ts";
import { levelOfGift } from "@app/core/companion";
import { isMedal, type ThingCode } from "../../thing-codes.ts";
import { useThingName } from "../../thing-names.ts";
import { roomWords } from "../../words.ts";
import type { NearWords } from "./describe-kit.ts";
import { ThingIcon } from "../../ui/thing.tsx";
import { RoomPanel } from "./room-panel.tsx";
import type { Gifts } from "./use-gifts.ts";
import "./arrange-panel.css";

interface ArrangePanelProps {
  readonly gifts: Gifts;
  readonly panel: RefCallback<HTMLElement>;
  readonly onBack: () => void;
}

/** Says what to do next, and holds the chest. */
export function ArrangePanel({ gifts, panel, onBack }: ArrangePanelProps): ReactNode {
  const say = useWords(roomWords);
  const words = useArrangeWords(gifts, onBack);
  const { hand, failure } = gifts;
  return (
    <RoomPanel
      words={words}
      picture={hand && <ThingIcon of={hand} />}
      panel={panel}
      onBack={onBack}
    >
      {failure && <FailureNote failure={failure} />}
      <Chest name={say("arrange.chest")} things={gifts.arrangement.chest} gifts={gifts} />
      <Chest name={say("arrange.medals")} things={gifts.arrangement.medals} gifts={gifts} />
    </RoomPanel>
  );
}

function useArrangeWords(gifts: Gifts, onDone: () => void): NearWords {
  const say = useWords(roomWords);
  const sayThing = useThingName();
  const { hand, arrangement, unwrap, putIntoChest } = gifts;
  if (hand !== undefined) {
    const from = isMedal(hand)
      ? say("arrange.earned")
      : fillText(say("arrange.from"), { level: String(levelOfGift(hand)) });
    return {
      title: sayThing(hand),
      lines: [{ id: "from", text: `${from} ${say("arrange.where")}` }],
      lead: { label: say("arrange.chest.put"), go: putIntoChest },
    };
  }
  return {
    title: say("arrange.title"),
    lines: [{ id: "how", text: say("arrange.how") }],
    lead:
      arrangement.waiting.length > 0
        ? { label: say("arrange.next"), go: unwrap }
        : { label: say("arrange.done"), go: onDone },
  };
}

interface ChestProps {
  readonly name: string;
  readonly things: readonly ThingCode[];
  readonly gifts: Gifts;
}

/** Things that are nowhere, in a row that a finger moves. Nothing while there are none. */
function Chest({ name, things, gifts: { hand, takeUp } }: ChestProps): ReactNode {
  const sayThing = useThingName();
  if (things.length === 0) return null;
  return (
    <ul className="room-chest" aria-label={name}>
      {things.map((code) => (
        <li key={code}>
          <button
            type="button"
            aria-label={sayThing(code)}
            aria-pressed={code === hand}
            onClick={() => {
              takeUp(code);
            }}
          >
            <ThingIcon of={code} />
          </button>
        </li>
      ))}
    </ul>
  );
}
