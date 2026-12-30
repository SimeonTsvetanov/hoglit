// What the descriptions of the places are made with: their shape, and the words and numbers in the language of the reader.
import type { ReactNode } from "react";
import {
  fillText,
  type Say,
  useLanguage,
  useSayCount,
  useSayPercent,
  useWords,
} from "../../../../shell/words/index.ts";
import { useGiftName } from "../../gift-names.ts";
import { useSayStep } from "../../ui/day-bar.tsx";
import { type RoomKey, roomWords } from "../../later-words.ts";
import { companionWords } from "../../words.ts";
import type { RoomFacts } from "../room-facts.ts";
import type { Gifts } from "./use-gifts.ts";
import type { RoomTime } from "./use-room-light.ts";
import type { Ways } from "./use-ways.ts";

/** A button that leads on. */
interface Lead {
  readonly label: string;
  readonly go: () => void;
}

/** The words on the panel. */
export interface NearWords {
  readonly title: string;
  readonly lines: readonly { readonly id: string; readonly text: ReactNode }[];
  /** The one button that leads on. Missing where nothing is behind the thing. */
  readonly lead: Lead | undefined;
  /** A second, quieter one. */
  readonly also?: Lead | undefined;
}

/** All that a description is made of. */
export interface Told {
  readonly facts: RoomFacts;
  readonly time: RoomTime;
  readonly ways: Ways;
  readonly gifts: Gifts;
}

/** Numbers its lines and leaves out those that have nothing to say. */
export function wordsOf(
  title: string,
  lines: readonly (ReactNode | undefined)[],
  label = "",
  go?: () => void,
): NearWords {
  return {
    title,
    lines: lines.flatMap((text, index) =>
      text === undefined ? [] : [{ id: String(index), text }],
    ),
    lead: go && { label, go },
  };
}

const useGrowthWords = () => useWords(companionWords);
const useRoomCounts = () => useSayCount(roomWords);

/** The words and the numbers, as they are said in the language of the reader. */
export interface Kit {
  readonly say: Say<RoomKey>;
  /** Of the words that are there without the room. */
  readonly sayGrowth: ReturnType<typeof useGrowthWords>;
  readonly sayGift: ReturnType<typeof useGiftName>;
  readonly sayCount: ReturnType<typeof useRoomCounts>;
  readonly sayPercent: ReturnType<typeof useSayPercent>;
  readonly sayStep: ReturnType<typeof useSayStep>;
  readonly language: ReturnType<typeof useLanguage>[0];
  readonly fill: (text: string, values: Readonly<Record<string, string>>) => string;
}
/** Says what one place says. */
export type Describe = (told: Told, kit: Kit) => NearWords;

/** Brings all that a description is written with. */
export function useKit(): Kit {
  const [language] = useLanguage();
  return {
    say: useWords(roomWords),
    sayGrowth: useGrowthWords(),
    sayGift: useGiftName(),
    sayCount: useRoomCounts(),
    sayPercent: useSayPercent(),
    sayStep: useSayStep(),
    language,
    fill: fillText,
  };
}
