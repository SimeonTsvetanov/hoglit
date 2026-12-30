// What the one thing with a function in each later cabin says when it is near, and where its button leads.
import type { CabinCode } from "@app/core/companion";
import {
  fillText,
  type Say,
  useLanguage,
  useSayCount,
  useWords,
} from "../../../../shell/words/index.ts";
import type { FurnishedCabin } from "../../room/gift-places.ts";
import type { RoomFacts } from "../../room/room-facts.ts";
import { type NearWords, wordsOf } from "../../room/ui/describe-kit.ts";
import type { Ways } from "../../room/ui/use-ways.ts";
import { type ShipKey, shipWords } from "../../later-words.ts";
import { writeMinutes, writeSeconds } from "../../write-amount.ts";
import type { ShipFacts } from "../ship-facts.ts";

interface Told {
  readonly facts: RoomFacts;
  readonly ship: ShipFacts;
  readonly ways: Ways;
}

const useShipCounts = () => useSayCount(shipWords);

interface Kit {
  readonly say: Say<ShipKey>;
  readonly sayCount: ReturnType<typeof useShipCounts>;
  readonly language: ReturnType<typeof useLanguage>[0];
}

type Describe = (told: Told, kit: Kit) => NearWords;

const galley: Describe = ({ facts: { day }, ship, ways }, { say, language }) => {
  const amount = `${writeMinutes(day.minutes, language)} / ${writeMinutes(day.goal, language)}`;
  const read =
    day.minutes === 0
      ? say("fixture.galley.empty")
      : fillText(say("fixture.galley.today"), { amount });
  return wordsOf(
    ship.goalIsReached ? say("fixture.galley.full") : read,
    [ship.goalIsReached ? read : undefined, say("fixture.galley.how")],
    say("fixture.galley.open"),
    ways.month,
  );
};

const library: Describe = ({ ship, ways }, { say, sayCount }) =>
  wordsOf(
    ship.finished === 0
      ? say("fixture.library.none")
      : sayCount("fixture.library.all", ship.finished),
    [
      ship.finishedThisYear > 0
        ? sayCount("fixture.library.year", ship.finishedThisYear)
        : undefined,
    ],
    say("fixture.library.open"),
    ways.shelf,
  );

const music: Describe = ({ ship: { secondsHeard }, ways }, { say, language }) =>
  wordsOf(
    secondsHeard < 60
      ? say("fixture.music.none")
      : fillText(say("fixture.music.time"), { time: writeSeconds(secondsHeard, language) }),
    [say("fixture.music.how")],
    say("fixture.library.open"),
    ways.shelf,
  );

const finds: Describe = ({ facts, ways }, { say }) =>
  wordsOf(
    fillText(say("fixture.finds.count"), {
      found: String(facts.finds.found),
      all: String(facts.finds.all),
    }),
    [say("fixture.finds.how")],
    say("fixture.finds.open"),
    ways.finds,
  );

const guest: Describe = ({ facts: { guests }, ways }, { say }) =>
  wordsOf(
    fillText(say("fixture.guest.met"), {
      met: String(guests.met),
      all: String(guests.all.length),
    }),
    [say("fixture.guest.how")],
    say("fixture.guest.open"),
    ways.guests,
  );

const chart: Describe = ({ ship, ways }, { say, sayCount, language }) =>
  wordsOf(
    sayCount("fixture.chart.days", ship.daysWithBook),
    [fillText(say("fixture.chart.hours"), { time: writeSeconds(ship.secondsInAll, language) })],
    say("fixture.chart.open"),
    ways.growth,
  );

const garden: Describe = ({ ship: { months }, ways }, { say, sayCount }) =>
  wordsOf(
    months.length === 0
      ? say("fixture.garden.none")
      : sayCount("fixture.garden.months", months.length),
    [say("fixture.garden.how")],
    say("fixture.garden.open"),
    ways.month,
  );

const lookout: Describe = ({ facts: { growth }, ship, ways }, { say }) =>
  wordsOf(
    growth.next.level === undefined
      ? say("fixture.lookout.star")
      : fillText(say("fixture.lookout.next"), { level: String(growth.next.level) }),
    [
      fillText(say("fixture.lookout.stars"), {
        found: String(ship.rewards.found),
        all: String(ship.rewards.all),
      }),
    ],
    say("fixture.lookout.open"),
    ways.rewards,
  );

const DESCRIPTIONS: Readonly<Record<FurnishedCabin, Describe>> = {
  galley,
  library,
  music,
  finds,
  guest,
  chart,
  garden,
  lookout,
};

/** Says whether the thing is awake: the soup is ready, a first book is written into the big one, and so on. */
export function isAwake(cabin: FurnishedCabin, { facts, ship }: Omit<Told, "ways">): boolean {
  switch (cabin) {
    case "galley":
      return ship.goalIsReached;
    case "library":
      return ship.finished > 0;
    case "music":
      return ship.secondsHeard >= 60;
    case "finds":
      return facts.finds.found > 0;
    case "guest":
      return facts.guests.met > 0;
    case "chart":
    case "garden":
    case "lookout":
      return true;
  }
}

/** Returns what the thing of a cabin says. The first cabin has none: its many things speak for themselves. */
export function useDescribeFixture(told: Told): (cabin: CabinCode) => NearWords | undefined {
  const [language] = useLanguage();
  const kit: Kit = { say: useWords(shipWords), sayCount: useShipCounts(), language };
  return (cabin) => (cabin === "home" ? undefined : DESCRIPTIONS[cabin](told, kit));
}
