// The hedgehog where the reader meets it first: in its boat on the water of the shelf, and on top of the menu. It is what the app
// is about, so it is no button among others: it is large, says how it is, and a tap leads to it.
import { ageOf, giftsUpTo, growthOf, levelOf, stepsOf, visitorNow } from "@app/core/companion";
import type { ReactNode } from "react";
import { closeScreen, openScreen, type PartProps } from "../../../shell/layers/index.ts";
import { Icon } from "../../../shell/look/index.ts";
import { fillText, useWords } from "../../../shell/words/index.ts";
import { BOAT } from "../drawing.ts";
import { todayOf } from "../today.ts";
import { useCompanion } from "../use-companion.ts";
import { companionWords } from "../words.ts";
import { DayBar, useMoodWords } from "./day-bar.tsx";
import { FindAboard } from "./find-aboard.tsx";
import { Hedgehog } from "./hedgehog.tsx";
import { LaterOpener } from "./later-opener.tsx";
import { wardrobeOf } from "../wardrobe/wardrobe.ts";
import "./hero.css";

/** On top of the shelf, whose title its name is: in its boat, down on the wave. */
export function ShelfHero({ context }: PartProps): ReactNode {
  return <Hero context={context} place="shelf" />;
}

/** On top of the menu, standing on its own plate and reaching over the edge of the panel. */
export function MenuHero({ context }: PartProps): ReactNode {
  return <Hero context={context} place="menu" />;
}

interface HeroProps extends PartProps {
  readonly place: "shelf" | "menu";
}

/** Not there until everything is known. */
function Hero({ context, place }: HeroProps): ReactNode {
  const view = useCompanion(context);
  if (view.state === "unreadable" && place === "shelf") {
    return (
      <div className="companion-berth">
        <OnlyTitle />
      </div>
    );
  }
  if (view.state !== "read") return null;
  if (place === "menu") return <Shown view={view} place={place} />;
  const { records, openedFinds } = view;
  const growth = growthOf(records.sessions, records.earlierGrowth);
  const level = levelOf(growth);
  const hasFind = stepsOf(growth) > openedFinds;
  return (
    <div className="companion-berth">
      <Shown view={view} place={place} />
      {hasFind && <FindAboard />}
      <LaterOpener
        age={ageOf(level)}
        level={level}
        mood={todayOf(records, view.goal).mood}
        chosen={view.outfit}
      />
    </div>
  );
}

/** From so many letters on a name gets smaller ones, or beside the boat it would be broken. */
const LONG_NAME = 9;

/** What stands on the shelf when the storage cannot tell more: a false level would be worse than none. Its screen says why. */
function OnlyTitle(): ReactNode {
  const say = useWords(companionWords);
  return (
    <button
      type="button"
      className="companion-hero"
      data-place="shelf"
      onClick={() => {
        openScreen("companion.home");
      }}
    >
      <span className="companion-hero-words">
        <NameAsTitle name={say("screen.title")} />
      </span>
    </button>
  );
}

/** The name as the title of the shelf. Its arrow shows that it can be pressed. */
function NameAsTitle({ name }: { readonly name: string }): ReactNode {
  const isLong = name.length >= LONG_NAME;
  const lastWord = name.lastIndexOf(" ") + 1;
  // The arrow never stands on a line of its own; a longer word may have to break itself.
  const isKeptWhole = isLong && lastWord > 0 && name.length - lastWord < LONG_NAME;
  return (
    <span className="companion-hero-name" data-long={isLong || undefined}>
      {name.slice(0, lastWord)}
      <span className="companion-hero-last" data-whole={isKeptWhole || undefined}>
        {name.slice(lastWord)}
        <Icon name="onward" />
      </span>
    </span>
  );
}

interface ShownProps extends Pick<HeroProps, "place"> {
  readonly view: Extract<ReturnType<typeof useCompanion>, { state: "read" }>;
}

function Shown({ view: { name, records, goal, things, outfit }, place }: ShownProps): ReactNode {
  const say = useWords(companionWords);
  // Without the way to the next level: the shelf does not say it, and the first visit is light.
  const growth = growthOf(records.sessions, records.earlierGrowth);
  const level = levelOf(growth);
  const today = todayOf(records, goal);
  const hasGift = giftsUpTo(level).some((code) => !things.has(code));
  const hasClothes = wardrobeOf(records, outfit).fresh.size > 0;
  // One line has room for one thing: first what waits to be taken, then who is there to be seen.
  const news =
    (hasGift && "hero.gift") ||
    (hasClothes && "hero.clothes") ||
    (visitorNow(stepsOf(growth)) !== undefined && "hero.guest");
  const feels = useMoodWords(today);
  const shown = { name: name ?? say("screen.title"), level: String(level) };
  return (
    <button
      type="button"
      className="companion-hero"
      data-place={place}
      // Its name is what it shows, so that a spoken "tap Quill" finds it. This says what only its picture shows.
      aria-description={place === "menu" ? undefined : feels}
      onClick={() => {
        if (place === "menu") closeScreen("sheet.menu");
        // One without a name gets it on its screen first; from then on its room is its home.
        openScreen(name === undefined ? "companion.home" : "companion.room");
      }}
    >
      <span className="companion-hero-picture">
        {place === "shelf" && <img className="companion-hero-boat" src={BOAT} alt="" />}
        <Hedgehog
          className="companion-hero-hedgehog"
          age={ageOf(level)}
          mood={today.mood}
          chosen={outfit}
        />
      </span>
      <span className="companion-hero-words">
        {place === "shelf" ? (
          <NameAsTitle name={shown.name} />
        ) : (
          <span className="companion-hero-name">{shown.name}</span>
        )}
        <span className="companion-hero-level">{fillText(say("growth.level"), shown)}</span>
        <DayBar today={today} saysToday={place === "shelf"} />
        {news && (
          <span className="companion-hero-gift">
            <Present /> {say(news)}
          </span>
        )}
        {place === "menu" && <span>{feels}</span>}
      </span>
    </button>
  );
}

/** A box with a bow, as the one in the room that holds the gift. */
function Present(): ReactNode {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M2 8h12v5.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 13.5zM1.200 4.5h13.600v2.700H1.200zM8 4.200C4 4.5 3.600.8 5.700.9 7.200 1 8 4.200 8 4.200S8.800 1 10.300.9C12.400.8 12 4.5 8 4.200z" />
    </svg>
  );
}
