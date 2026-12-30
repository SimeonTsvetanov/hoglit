// The wardrobe: what the finished books have brought to wear, place by place. A press dresses the hedgehog at once.
import { ageOf, growthOf, levelOf, WEAR_PLACES } from "@app/core/companion";
import type { Failure } from "@app/core/contracts";
import { type ReactNode, useEffect, useState } from "react";
import { FailureNote, type PartProps, Sheet } from "../../../shell/layers/index.ts";
import { fillText, useWords } from "../../../shell/words/index.ts";
import { todayOf } from "../today.ts";
import { Hedgehog } from "../ui/hedgehog.tsx";
import { useCompanion } from "../use-companion.ts";
import { useClothesWords } from "../use-later-texts.ts";
import { clothesWords } from "../later-words.ts";
import { ClothesRow } from "./clothes-row.tsx";
import { keepSeen, wear } from "./outfit.ts";
import { type Wardrobe as Clothes, wardrobeOf } from "./wardrobe.ts";
import "./wardrobe-sheet.css";

type View = Extract<ReturnType<typeof useCompanion>, { state: "read" }>;

/** Opens the wardrobe once its texts are there. */
export function WardrobeSheet({ context }: PartProps): ReactNode {
  return useClothesWords() && <Wardrobe context={context} />;
}

function Wardrobe({ context }: PartProps): ReactNode {
  const say = useWords(clothesWords);
  const view = useCompanion(context);
  if (view.state === "reading") return null; // for a moment: an empty wardrobe would look like a loss
  if (view.state === "read") return <Open context={context} view={view} />;
  return (
    <Sheet title={say("title")}>
      <FailureNote failure={view.failure} />
    </Sheet>
  );
}

function Open({ context, view }: PartProps & { readonly view: View }): ReactNode {
  const say = useWords(clothesWords);
  const { records, goal, outfit } = view;
  const wardrobe = wardrobeOf(records, outfit);
  const fresh = useSeen(context, wardrobe);
  const [failure, setFailure] = useState<Failure>();
  const age = ageOf(levelOf(growthOf(records.sessions, records.earlierGrowth)));
  const count = { owned: String(wardrobe.owned.length), all: String(wardrobe.all) };
  return (
    <Sheet
      title={say("title")}
      isTall
      isCrownInside
      crown={
        <div className="wardrobe-crown">
          <p>
            <strong>{fillText(say("count"), count)}</strong>
            {say("rule")}
          </p>
          <Hedgehog
            className="wardrobe-hedgehog"
            {...{ age, chosen: outfit, mood: todayOf(records, goal).mood }}
            label={say("picture")}
          />
        </div>
      }
    >
      {failure && <FailureNote failure={failure} />}
      <div className="wardrobe">
        {WEAR_PLACES.map((place) => (
          <ClothesRow
            key={place}
            {...{ place, age, wardrobe, fresh }}
            chosen={outfit[place]}
            onChoose={(code) => {
              void wear(context, place, code).then(setFailure);
            }}
          />
        ))}
      </div>
    </Sheet>
  );
}

/** Keeps that everything in it was seen, and returns what was new when it opened: that stays marked until it closes. */
function useSeen(context: PartProps["context"], { owned, fresh }: Clothes): Clothes["fresh"] {
  const [newWhenOpened] = useState(fresh);
  const count = owned.length;
  useEffect(() => {
    // When it is not kept, they are only new once more the next time.
    if (newWhenOpened.size > 0) void keepSeen(context, count);
  }, [context, newWhenOpened, count]);
  return newWhenOpened;
}
