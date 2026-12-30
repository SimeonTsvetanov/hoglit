// The pieces for one place: what the age wears by itself, nothing, and all others in the order in which the books bring them.
import {
  type Age,
  CLOTHES,
  type ClothesCode,
  isClothesCode,
  type WearPlace,
  WEARS_NOTHING,
} from "@app/core/companion";
import type { ReactNode } from "react";
import { Section } from "../../../shell/look/index.ts";
import { fillText, useWords } from "../../../shell/words/index.ts";
import { type ClothesKey, clothesWords } from "../later-words.ts";
import { ClothesIcon } from "./clothes-icon.tsx";
import { CLOTHES_NAMES } from "./clothes-names.ts";
import type { Wardrobe } from "./wardrobe.ts";
import { OWN_CLOTHES, type WornCode } from "./worn.ts";
import "./clothes-row.css";

interface ClothesRowProps {
  readonly place: WearPlace;
  readonly age: Age;
  readonly wardrobe: Wardrobe;
  /** What was new when the wardrobe opened. */
  readonly fresh: ReadonlySet<ClothesCode>;
  /** The stored code. Without one it wears what belongs to its age. */
  readonly chosen: string | undefined;
  /** Hears what was pressed; `undefined` is what belongs to the age. */
  readonly onChoose: (code: string | undefined) => void;
}

const PLACE_NAMES = {
  head: "place.head",
  eyes: "place.eyes",
  neck: "place.neck",
} as const satisfies Readonly<Record<WearPlace, ClothesKey>>;

/** Draws the row. A piece that no book has brought yet shows its shape and the number of its book. */
export function ClothesRow(props: ClothesRowProps): ReactNode {
  const { place, age, wardrobe, fresh, chosen, onChoose } = props;
  const say = useWords(clothesWords);
  const own = OWN_CLOTHES[age][place];
  const isUsual = chosen === undefined || (chosen !== WEARS_NOTHING && !isClothesCode(chosen));
  return (
    <Section title={say(PLACE_NAMES[place])}>
      <ul className="clothes-row">
        {own && (
          <Choice
            name={say("usual")}
            piece={own}
            isOn={isUsual}
            onPress={() => {
              onChoose(undefined);
            }}
            {...{ place }}
          />
        )}
        <Choice
          name={say("nothing")}
          isOn={chosen === WEARS_NOTHING || (isUsual && !own)}
          onPress={() => {
            // Where the age wears nothing by itself, "nothing" needs no record, and a later age may bring something.
            onChoose(own ? WEARS_NOTHING : undefined);
          }}
          {...{ place }}
        />
        {CLOTHES.map(({ code, on }, index) => {
          if (on !== place) return null;
          const name = say(CLOTHES_NAMES[code]);
          return wardrobe.owned.includes(code) ? (
            <Choice
              key={code}
              name={name}
              isNew={fresh.has(code)}
              piece={code}
              isOn={chosen === code}
              onPress={() => {
                onChoose(code);
              }}
              {...{ place }}
            />
          ) : (
            <li key={code} className="clothes-locked">
              <ClothesIcon piece={code} place={place} isLocked />
              <span>{fillText(say("locked"), { book: String(index + 1) })}</span>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

interface ChoiceProps {
  readonly name: string;
  readonly place: WearPlace;
  /** Missing for "nothing". */
  readonly piece?: WornCode;
  readonly isOn: boolean;
  readonly isNew?: boolean;
  readonly onPress: () => void;
}

function Choice({ name, place, piece, isOn, isNew = false, onPress }: ChoiceProps): ReactNode {
  const say = useWords(clothesWords);
  return (
    <li>
      <button
        type="button"
        className="clothes-choice"
        aria-pressed={isOn}
        aria-label={isNew ? fillText(say("new"), { name }) : name}
        data-new={isNew || undefined}
        onClick={onPress}
      >
        <ClothesIcon piece={piece} place={place} />
        <span>{name}</span>
      </button>
    </li>
  );
}
