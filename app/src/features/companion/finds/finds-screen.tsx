// The collection: every find from the sea, those that were found and the shapes of the others, and when the next rare one comes.
import type { FindRarity } from "@app/core/companion";
import type { ReactNode } from "react";
import { FailureNote, openScreen, type PartProps, Screen } from "../../../shell/layers/index.ts";
import { Button, Section } from "../../../shell/look/index.ts";
import { fillText, useSayCount, useWords } from "../../../shell/words/index.ts";
import { useCompanion } from "../use-companion.ts";
import { useFindWords } from "../use-later-texts.ts";
import { findWords } from "../later-words.ts";
import { type Collection, collectionOf } from "./collection.ts";
import { FindGrid } from "./find-grid.tsx";
import "./finds-screen.css";

/** Shows the collection once its texts are there. */
export function FindsScreen({ context }: PartProps): ReactNode {
  return useFindWords() && <OpenCollection context={context} />;
}

function OpenCollection({ context }: PartProps): ReactNode {
  const say = useWords(findWords);
  const view = useCompanion(context);
  if (view.state === "reading") return null; // for a moment: an empty collection would look like a loss
  const collection = view.state === "read" && collectionOf(view.records, view.openedFinds);
  // Its one button is there only while something waits.
  const isToRead = collection !== false && collection.waiting.length === 0;
  return (
    <Screen title={say("title")} isWide isToRead={isToRead}>
      {view.failure && <FailureNote failure={view.failure} />}
      {collection && <Groups collection={collection} />}
    </Screen>
  );
}

/** The rarest first: that is what one comes to look for. */
const ORDER: readonly FindRarity[] = ["treasure", "seldom", "common"];

function Groups({ collection }: { readonly collection: Collection }): ReactNode {
  const say = useWords(findWords);
  const sayCount = useSayCount(findWords);
  const { found, all, waiting, groups, until } = collection;
  const when = {
    treasure: sayCount("treasure.next", until.treasure),
    seldom: sayCount("seldom.next", until.seldom),
    common: say("common.when"),
  } as const satisfies Readonly<Record<FindRarity, string>>;
  return (
    <div className="finds">
      <div className="finds-count">
        <strong>{fillText(say("count"), { found: String(found), all: String(all) })}</strong>
        <p>{say("rule")}</p>
        {waiting.length > 0 && (
          <Button
            kind="main"
            onClick={() => {
              openScreen("sheet.finds");
            }}
          >
            {sayCount("waits", waiting.length)}
          </Button>
        )}
      </div>
      {ORDER.map((rarity) => (
        <Section key={rarity} title={say(rarity)}>
          <p className="finds-when">{when[rarity]}</p>
          <FindGrid finds={groups[rarity]} tellsStories={rarity === "treasure"} />
        </Section>
      ))}
    </div>
  );
}
