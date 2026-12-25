// The hedgehog where the reader meets it first: in its boat on the water of the shelf, and on top of the menu. It is what the app
// is about, so it is no button among others: it is large, says how it is, and a tap leads to it.
import { ageOf, growthOf, levelOf } from "@app/core/companion";
import type { ReactNode } from "react";
import { closeScreen, openScreen, type PartProps } from "../../../shell/layers/index.ts";
import { fillText, useWords } from "../../../shell/words/index.ts";
import { BOAT, drawingOf } from "../drawing.ts";
import { healthNow } from "../health-now.ts";
import { useCompanion } from "../use-companion.ts";
import { companionWords } from "../words.ts";
import { HealthBar, useHealthWords } from "./vital-signs.tsx";
import "./hero.css";

/** On the shelf: beside the title, in its boat, down on the wave. */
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

/** Not there until everything is known, and not when the storage cannot tell it: a false level would be worse than none. */
function Hero({ context, place }: HeroProps): ReactNode {
  const view = useCompanion(context);
  if (view.state !== "read") return null;
  return <Shown view={view} place={place} />;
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
        <span className="companion-hero-name">{shown.name}</span>
        <span className="companion-hero-level">{fillText(say("growth.level"), shown)}</span>
        <HealthBar health={now.health} />
        {place === "menu" && <span className="companion-hero-feels">{feels}</span>}
      </span>
    </button>
  );
}
