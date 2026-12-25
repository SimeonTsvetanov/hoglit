// The panel while the room is being arranged: what is in the hand, the chest with everything that is nowhere, and the next gift.
import type { ReactNode, RefCallback } from "react";
import { FailureNote } from "../../../../shell/layers/index.ts";
import { fillText, useWords } from "../../../../shell/words/index.ts";
import { levelOfGift } from "@app/core/companion";
import { useGiftName } from "../../gift-names.ts";
import { roomWords } from "../../words.ts";
import type { NearWords } from "./describe.tsx";
import { GiftIcon } from "../../ui/gift.tsx";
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
  const words = useArrangeWords(gifts, onBack);
  const { hand, failure } = gifts;
  return (
    <RoomPanel words={words} picture={hand && <GiftIcon of={hand} />} panel={panel} onBack={onBack}>
      {failure && <FailureNote failure={failure} />}
      <Chest gifts={gifts} />
    </RoomPanel>
  );
}

function useArrangeWords(gifts: Gifts, onDone: () => void): NearWords {
  const say = useWords(roomWords);
  const sayGift = useGiftName();
  const { hand, arrangement, unwrap, putIntoChest } = gifts;
  if (hand !== undefined) {
    const from = fillText(say("arrange.from"), { level: String(levelOfGift(hand)) });
    return {
      title: sayGift(hand),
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

/** What lies in the chest, in a row that a finger moves. Nothing while it is empty. */
function Chest({ gifts }: { readonly gifts: Gifts }): ReactNode {
  const say = useWords(roomWords);
  const sayGift = useGiftName();
  const { arrangement, hand, takeUp } = gifts;
  if (arrangement.chest.length === 0) return null;
  return (
    <ul className="room-chest" aria-label={say("arrange.chest")}>
      {arrangement.chest.map((code) => (
        <li key={code}>
          <button
            type="button"
            aria-label={sayGift(code)}
            aria-pressed={code === hand}
            onClick={() => {
              takeUp(code);
            }}
          >
            <GiftIcon of={code} />
          </button>
        </li>
      ))}
    </ul>
  );
}
