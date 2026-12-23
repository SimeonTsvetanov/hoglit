// The shelf: the home screen of the app.
import type { ReactNode } from "react";
import { openScreen, Screen, useHasScreen } from "../../../shell/layers/index.ts";
import { Button, Water } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { libraryWords } from "../words.ts";
import "./shelf-screen.css";

/** Shows the reader's books; so far there are none, only the empty covers of the first ones. */
export function ShelfScreen(): ReactNode {
  const say = useWords(libraryWords);
  // Settings can be missing in a build; a button that leads nowhere would be worse than none.
  const hasSettings = useHasScreen("main.settings");
  return (
    <Screen title={say("shelf.title")}>
      <Water>
        <div className="library-empty-covers" aria-hidden="true">
          <span className="library-empty-cover" />
          <span className="library-empty-cover" />
          <span className="library-empty-cover" />
        </div>
        <p className="library-empty">{say("shelf.empty")}</p>
        {/* TODO(wave 1): the way to Settings moves to the page of the hedgehog. */}
        {hasSettings && (
          <div className="library-actions">
            <Button
              onClick={() => {
                openScreen("main.settings");
              }}
            >
              {say("shelf.settings")}
            </Button>
          </div>
        )}
      </Water>
    </Screen>
  );
}
