// The sheet with the picture that a reader can share: it shows all that is on it before anything leaves the app.
import { ageOf, growthOf, levelOf, stageOf } from "@app/core/companion";
import type { ReactNode } from "react";
import { FailureNote, type PartProps, Sheet } from "../../../shell/layers/index.ts";
import { fillText, useLaterWords, useWords } from "../../../shell/words/index.ts";
import { useStageName } from "../ship/stage-name.ts";
import { useCompanion } from "../use-companion.ts";
import { useShipWords } from "../use-later-texts.ts";
import { companionWords } from "../words.ts";
import { cardWords } from "./card-words.ts";
import { isNightNow } from "./is-night-now.ts";
import { type Card, drawCard } from "./draw-card.ts";
import { SharedPicture } from "./shared-picture.tsx";
import { ADDRESS } from "./write-texts.ts";

/** Opens the picture once its texts are there and the level is known. */
export function CardSheet({ context }: PartProps): ReactNode {
  const words = useLaterWords(cardWords);
  if (words === "missing") throw new Error("The texts of the picture did not load.");
  const hasShip = useShipWords();
  const view = useCompanion(context);
  if (words !== "there" || !hasShip || view.state === "reading") return null;
  return <Opened context={context} view={view} />;
}

type View = Exclude<ReturnType<typeof useCompanion>, { state: "reading" }>;

function Opened({ context, view }: PartProps & { readonly view: View }): ReactNode {
  const say = useWords(cardWords);
  const sayCompanion = useWords(companionWords);
  const sayStage = useStageName();
  if (view.state === "unreadable") {
    return (
      <Sheet title={sayCompanion("screen.title")}>
        <FailureNote failure={view.failure} />
      </Sheet>
    );
  }
  const name = view.name ?? sayCompanion("screen.title");
  const level = levelOf(growthOf(view.records.sessions, view.records.earlierGrowth));
  const levelText = { level: String(level), ship: sayStage(stageOf(level)) };
  const card: Card = {
    age: ageOf(level),
    mood: "proud",
    chosen: view.outfit,
    level,
    isNight: isNightNow(),
    texts: {
      name,
      level: fillText(say("on.level"), levelText),
      motto: say("on.motto"),
      address: ADDRESS,
    },
  };
  return (
    <Sheet title={fillText(say("title"), { name })} isTall>
      <SharedPicture
        key={JSON.stringify(card)}
        context={context}
        name={`hoglit-${String(level)}.jpg`}
        draw={() => drawCard(card)}
        alt={fillText(say("picture"), { name, level: String(level) })}
        wait={fillText(say("wait"), { name })}
        note={say("note")}
      />
    </Sheet>
  );
}
