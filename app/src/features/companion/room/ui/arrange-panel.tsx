// The panel while a cabin is being arranged: what is in the hand, the chest with all that is nowhere and has a place there, and the
// next gift.
import type { ReactNode, RefCallback } from "react";
import { FailureNote } from "../../../../shell/layers/index.ts";
import { useWords } from "../../../../shell/words/index.ts";
import { useSayFrom, useThingName } from "../../thing-names.ts";
import { roomWords } from "../../later-words.ts";
import { Chest } from "./chest.tsx";
import type { NearWords } from "./describe-kit.ts";
import { ThingIcon } from "../../ui/thing.tsx";
import { RoomPanel } from "./room-panel.tsx";
import type { Gifts } from "./use-gifts.ts";

interface ArrangePanelProps {
  readonly gifts: Gifts;
  readonly panel: RefCallback<HTMLElement>;
  readonly onBack: () => void;
  /** What belongs to the cabin that is seen: the way to the others, and its paints. */
  readonly children?: ReactNode;
}

/** Says what to do next, and holds the chest. */
export function ArrangePanel({ gifts, panel, onBack, children }: ArrangePanelProps): ReactNode {
  const say = useWords(roomWords);
  const words = useArrangeWords(gifts, onBack);
  const { hand, failure, chestHere, takeUp } = gifts;
  const row = { hand, onTake: takeUp };
  return (
    <RoomPanel
      words={words}
      picture={hand && <ThingIcon of={hand} />}
      panel={panel}
      onBack={onBack}
    >
      {failure && <FailureNote failure={failure} />}
      {children}
      <Chest name={say("arrange.chest")} things={chestHere.things} {...row} />
      <Chest name={say("arrange.medals")} things={chestHere.medals} {...row} />
    </RoomPanel>
  );
}

function useArrangeWords(gifts: Gifts, onDone: () => void): NearWords {
  const say = useWords(roomWords);
  const sayThing = useThingName();
  const sayFrom = useSayFrom();
  const { hand, arrangement, unwrap, putIntoChest } = gifts;
  if (hand !== undefined) {
    const from = sayFrom(hand) ?? say("arrange.earned");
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
