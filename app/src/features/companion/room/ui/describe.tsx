// What each place of the room says when it is near, and where its button leads. A number that does not exist yet is not said.
import { giftOfLevel, levelOfGift } from "@app/core/companion";
import type { ReactNode } from "react";
import {
  fillText,
  useLanguage,
  useSayCount,
  useSayPercent,
  useWords,
} from "../../../../shell/words/index.ts";
import { useSayStep } from "../../ui/day-bar.tsx";
import { WhatIsMissing } from "../../ui/growth-now.tsx";
import { useGiftName } from "../../gift-names.ts";
import { companionWords, roomWords } from "../../words.ts";
import { writeHour, writeSeconds } from "../../write-amount.ts";
import type { NearThing } from "../places.ts";
import type { RoomFacts } from "../room-facts.ts";
import type { RoomTime } from "./use-room-light.ts";
import type { Gifts } from "./use-gifts.ts";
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
interface Told {
  readonly facts: RoomFacts;
  readonly time: RoomTime;
  readonly ways: Ways;
  readonly gifts: Gifts;
}

/** Numbers its lines and leaves out those that have nothing to say. */
function wordsOf(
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

function useKit() {
  const say = useWords(roomWords);
  const sayCount = useSayCount(roomWords);
  const sayGrowth = useWords(companionWords);
  const sayPercent = useSayPercent();
  const [language] = useLanguage();
  const fill = (text: string, values: Readonly<Record<string, string>>): string =>
    fillText(text, values);
  const sayStep = useSayStep();
  const sayGift = useGiftName();
  return { say, sayGrowth, sayGift, sayCount, sayPercent, sayStep, language, fill };
}

type Kit = ReturnType<typeof useKit>;
type Describe = (told: Told, kit: Kit) => NearWords;

/** Writes the time as the phone does: "10:15", "10:15 AM". */
export function writeClock(
  { hours, minutes }: Pick<RoomTime, "hours" | "minutes">,
  language: string,
): string {
  return new Intl.DateTimeFormat(language, {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(2026, 0, 1, hours, minutes)));
}

const writeMonth = (today: string, language: string): string =>
  new Intl.DateTimeFormat(language, { month: "long", timeZone: "UTC" }).format(new Date(today));

const clock: Describe = ({ facts, time }, { say, fill, language }) =>
  wordsOf(fill(say("room.clock.title"), { clock: writeClock(time, language) }), [
    facts.secondsToday >= 60
      ? fill(say("room.clock.today"), { time: writeSeconds(facts.secondsToday, language) })
      : undefined,
    facts.favouriteHour === undefined
      ? say("room.clock.hands")
      : fill(say("room.clock.hour"), { hour: writeHour(facts.favouriteHour, language) }),
  ]);

const PARTS = {
  day: "room.window.day",
  sunset: "room.window.sunset",
  night: "room.window.night",
} as const;

const window: Describe = ({ time }, { say }) =>
  wordsOf(say(PARTS[time.partOfDay]), [say("room.window.follows")]);

const calendar: Describe = ({ facts: { month, today }, ways }, { say, sayCount, fill, language }) =>
  wordsOf(
    month.daysWithBook === 0
      ? say("room.calendar.empty")
      : sayCount("room.calendar.days", month.daysWithBook),
    [
      month.seconds >= 60
        ? fill(say("room.calendar.time"), {
            time: writeSeconds(month.seconds, language),
            month: writeMonth(today, language),
          })
        : undefined,
      say("room.calendar.dots"),
    ],
    say("room.calendar.open"),
    ways.month,
  );

const bookcase: Describe = ({ facts: { shelf }, ways }, { say, sayCount }) =>
  shelf.books === 0
    ? wordsOf(
        say("room.bookcase.empty"),
        [say("room.bookcase.first")],
        say("room.bookcase.open"),
        ways.shelf,
      )
    : wordsOf(
        sayCount("room.bookcase.books", shelf.books),
        [
          shelf.finished > 0
            ? sayCount("room.bookcase.finished", shelf.finished)
            : say("room.bookcase.band"),
        ],
        say("room.bookcase.open"),
        ways.shelf,
      );

const ruler: Describe = ({ facts: { growth }, ways }, { say, sayGrowth, fill }) =>
  wordsOf(
    fill(sayGrowth("growth.level"), { level: String(growth.level) }),
    [say("room.ruler.climbs")],
    say("room.ruler.open"),
    ways.growth,
  );

/** A gift that waits comes first. Else the box says what the next level brings, and leads to what is there already. */
const gift: Describe = (told, kit) =>
  told.gifts.arrangement.waiting.length > 0 ? giftThatWaits(told, kit) : nextGift(told, kit);

const giftThatWaits: Describe = ({ gifts: { arrangement, unwrap } }, { say, sayCount, fill }) => {
  const [first] = arrangement.waiting;
  const after = arrangement.waiting.length - 1;
  return wordsOf(
    fill(say("room.gift.waits"), { level: String(first && levelOfGift(first)) }),
    [after > 0 ? sayCount("room.gift.after", after) : undefined],
    say("room.gift.unwrap"),
    unwrap,
  );
};

const nextGift: Describe = (
  { facts: { growth }, ways, gifts: { arrangement, startArranging } },
  { say, sayGift, sayPercent, fill },
) => {
  const { next, share } = growth;
  const inside = next.level === undefined ? undefined : giftOfLevel(next.level);
  const done = Math.floor(share * 100);
  const words = wordsOf(
    next.level === undefined
      ? say("room.gift.star")
      : fill(say("room.gift.level"), { level: String(next.level) }),
    [
      inside && fill(say("room.gift.inside"), { gift: sayGift(inside) }),
      <WhatIsMissing key="missing" next={next} />,
      done > 0 ? fill(say("room.gift.done"), { percent: sayPercent(done) }) : undefined,
    ],
    say(ways.rewards ? "room.gift.open" : "room.ruler.open"),
    ways.rewards ?? ways.growth,
  );
  const hasThings =
    arrangement.chest.length + arrangement.medals.length + arrangement.placed.size > 0;
  if (!hasThings) return words;
  return { ...words, lead: { label: say("arrange.title"), go: startArranging }, also: words.lead };
};

/** What waits in the boat comes first. */
const jar: Describe = ({ facts: { finds }, ways }, { say, sayCount, fill }) => {
  const treasure = sayCount("room.jar.treasure", finds.until.treasure);
  if (finds.waiting.length > 0) {
    return wordsOf(
      say("room.jar.waits"),
      [say("room.jar.rule"), treasure],
      say("room.jar.look"),
      ways.boat,
    );
  }
  const counts = { found: String(finds.found), all: String(finds.all) };
  return wordsOf(
    finds.found === 0 ? say("room.jar.empty") : fill(say("room.jar.found"), counts),
    [say("room.jar.rule"), treasure],
    say("room.jar.open"),
    ways.finds,
  );
};

const desk: Describe = ({ facts: { toRead, secondsLeft }, ways }, { say, fill, language }) => {
  if (toRead === undefined) {
    return wordsOf(
      say("room.desk.empty"),
      [say("room.desk.first")],
      say("room.bookcase.open"),
      ways.shelf,
    );
  }
  const { read } = ways;
  return wordsOf(
    toRead.title,
    [
      secondsLeft === undefined || secondsLeft < 60
        ? say("room.desk.waits")
        : fill(say("room.desk.left"), { time: writeSeconds(secondsLeft, language) }),
    ],
    say("room.desk.read"),
    read &&
      (() => {
        read(toRead.id);
      }),
  );
};

const gramophone: Describe = ({ facts: { toHear }, ways }, { say }) => {
  if (toHear === undefined) {
    return wordsOf(
      say("room.gramophone.empty"),
      [say("room.gramophone.first")],
      say("room.bookcase.open"),
      ways.shelf,
    );
  }
  const { listen } = ways;
  return wordsOf(
    toHear.title,
    [say(toHear.isBegun ? "room.gramophone.goesOn" : "room.gramophone.new")],
    say("room.gramophone.listen"),
    listen &&
      (() => {
        listen(toHear.id);
      }),
  );
};

/** The drawer under the bed is the wardrobe. */
const bed: Describe = ({ facts: { clothes }, ways }, { say, fill }) =>
  wordsOf(
    say("room.bed.title"),
    [
      clothes.fresh.size > 0 ? say("room.bed.new") : undefined,
      fill(say("room.bed.count"), {
        owned: String(clothes.owned.length),
        all: String(clothes.all),
      }),
      say("room.bed.rule"),
    ],
    say("room.bed.open"),
    ways.wardrobe,
  );

const lighthouse: Describe = ({ facts: { month, day } }, { say, sayCount, sayStep }) =>
  wordsOf(
    month.steps === 0
      ? say("room.lighthouse.empty")
      : sayCount("room.lighthouse.floors", month.steps),
    [sayStep(day), say("room.lighthouse.grows")],
  );

const leftWall: Describe = (_told, { say }) =>
  wordsOf(say("room.leftWall"), [say("room.leftWall.touch")]);
const rightWall: Describe = (_told, { say }) =>
  wordsOf(say("room.rightWall"), [say("room.rightWall.touch")]);

const DESCRIBE: Readonly<Record<NearThing, Describe>> = {
  leftWall,
  rightWall,
  bookcase,
  calendar,
  clock,
  window,
  ruler,
  desk,
  gift,
  gramophone,
  lighthouse,
  jar,
  bed,
};

const NAMES = {
  bookcase: "room.bookcase",
  calendar: "room.calendar",
  clock: "room.clock",
  window: "room.window",
  ruler: "room.ruler",
  desk: "room.desk",
  gift: "room.gift",
  gramophone: "room.gramophone",
  lighthouse: "room.lighthouse",
  jar: "room.jar",
  bed: "room.bed",
  leftWall: "room.leftWall",
  rightWall: "room.rightWall",
} as const satisfies Readonly<Record<NearThing, string>>;

/** Returns what a place says, and its name with its number for whoever does not see the picture. */
export function useDescribe(told: Told): {
  readonly describe: (place: NearThing) => NearWords;
  readonly nameOf: (place: NearThing) => string;
} {
  const kit = useKit();
  const describe = (place: NearThing): NearWords => DESCRIBE[place](told, kit);
  return {
    describe,
    nameOf: (place) => {
      const [name, title] = [kit.say(NAMES[place]), describe(place).title];
      return name === title ? name : `${name}: ${title}`;
    },
  };
}
