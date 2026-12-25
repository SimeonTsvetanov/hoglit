// The hedgehog where the reader meets it first: in its boat on the water of the shelf, and on top of the menu. It is what the app
// is about, so it is no button among others: it is large, says how it is, and a tap leads to it.
import { ageOf, growthOf, levelOf } from "@app/core/companion";
import type { ReactNode } from "react";
import { closeScreen, openScreen, type PartProps } from "../../../shell/layers/index.ts";
import { Icon } from "../../../shell/look/index.ts";
import { fillText, useWords } from "../../../shell/words/index.ts";
import { BOAT, drawingOf } from "../drawing.ts";
import { todayOf } from "../today.ts";
import { useCompanion } from "../use-companion.ts";
import { companionWords } from "../words.ts";
import { DayBar, useMoodWords } from "./day-bar.tsx";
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
  if (view.state === "unreadable" && place === "shelf") return <OnlyTitle />;
  if (view.state !== "read") return null;
  return <Shown view={view} place={place} />;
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

function Shown({ view: { name, records, goal }, place }: ShownProps): ReactNode {
  const say = useWords(companionWords);
  // Without the way to the next level: the shelf does not say it, and the first visit is light.
  const level = levelOf(growthOf(records.sessions, records.earlierGrowth));
  const today = todayOf(records, goal);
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
        <img className="companion-hero-hedgehog" src={drawingOf(ageOf(level), today.mood)} alt="" />
      </span>
      <span className="companion-hero-words">
        {place === "shelf" ? (
          <NameAsTitle name={shown.name} />
        ) : (
          <span className="companion-hero-name">{shown.name}</span>
        )}
        <span className="companion-hero-level">{fillText(say("growth.level"), shown)}</span>
        <DayBar today={today} saysToday={place === "shelf"} />
        {place === "menu" && <span>{feels}</span>}
      </span>
    </button>
  );
}
