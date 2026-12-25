// The hedgehog where the reader meets it first: in its boat on the water of the shelf, and on top of the menu. It is what the app
// is about, so it is no button among others: it is large, says how it is, and a tap leads to it.
import { ageOf, growthOf, levelOf } from "@app/core/companion";
import { secondsByDay } from "@app/core/metrics";
import type { ReactNode } from "react";
import { closeScreen, openScreen, type PartProps } from "../../../shell/layers/index.ts";
import { Icon } from "../../../shell/look/index.ts";
import { fillText, useLanguage, useWords, writeSeconds } from "../../../shell/words/index.ts";
import { BOAT, drawingOf } from "../drawing.ts";
import { healthNow } from "../health-now.ts";
import { useCompanion } from "../use-companion.ts";
import { companionWords } from "../words.ts";
import { HealthBar, useHealthWords } from "./vital-signs.tsx";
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
  return (
    <span className="companion-hero-name" data-long={name.length >= LONG_NAME || undefined}>
      {name}
      <Icon name="onward" />
    </span>
  );
}

interface ShownProps extends Pick<HeroProps, "place"> {
  readonly view: Extract<ReturnType<typeof useCompanion>, { state: "read" }>;
}

function Shown({ view: { name, records }, place }: ShownProps): ReactNode {
  const say = useWords(companionWords);
  // Without the way to the next level: the shelf does not say it, and the first visit is light.
  const level = levelOf(growthOf(records.sessions, records.earlierGrowth));
  const now = healthNow(records);
  const feels = useHealthWords(now);
  const shown = { name: name ?? say("screen.title"), level: String(level) };
  const health = fillText(say("health.label"), { health: String(now.health) });
  return (
    <button
      type="button"
      className="companion-hero"
      data-place={place}
      data-feeling={now.feeling}
      // Its name is what it shows, so that a spoken "tap Quill" finds it. This says what the bar shows, and what is not written.
      aria-description={(place === "menu" ? [health] : [health, feels]).join(" ")}
      onClick={() => {
        if (place === "menu") closeScreen("sheet.menu");
        // One without a name gets it on its screen first; from then on its room is its home.
        openScreen(name === undefined ? "companion.home" : "companion.room");
      }}
    >
      <span className="companion-hero-picture">
        {place === "shelf" && <img className="companion-hero-boat" src={BOAT} alt="" />}
        <img className="companion-hero-hedgehog" src={drawingOf(ageOf(level))} alt="" />
      </span>
      <span className="companion-hero-words">
        {place === "shelf" ? (
          <NameAsTitle name={shown.name} />
        ) : (
          <span className="companion-hero-name">{shown.name}</span>
        )}
        <span className="companion-hero-level">{fillText(say("growth.level"), shown)}</span>
        <HealthBar health={now.health} />
        {place === "menu" ? <span>{feels}</span> : <ReadToday records={records} />}
      </span>
    </button>
  );
}

/** How long the reader has read and listened today. Also "0 min", or the line would come and go under the bar. */
function ReadToday({ records }: Pick<ShownProps["view"], "records">): ReactNode {
  const say = useWords(companionWords);
  const [language] = useLanguage();
  const time = writeSeconds(secondsByDay(records).get(records.today) ?? 0, language);
  return (
    <span className="companion-hero-today">
      <Icon name="book" />
      {fillText(say("hero.today"), { time })}
    </span>
  );
}
