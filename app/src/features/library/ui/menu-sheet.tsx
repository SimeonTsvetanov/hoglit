// The menu: the one place that leads to every other. Each feature brings its own row, so this sheet names none.
import type { ReactNode } from "react";
import { closeScreen, openScreen, Sheet, useMenuRows } from "../../../shell/layers/index.ts";
import { Button } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { libraryWords } from "../words.ts";
import "./menu-sheet.css";

/** Shows a button for each row. The menu closes before the screen opens, so Back leads past it. */
export function MenuSheet(): ReactNode {
  const say = useWords(libraryWords);
  const rows = useMenuRows();
  return (
    <Sheet title={say("shelf.menu")}>
      <nav className="library-menu" aria-label={say("shelf.menu")}>
        {rows.map(({ opens, text }) => (
          <Button
            key={opens}
            onClick={() => {
              closeScreen("sheet.menu");
              openScreen(opens);
            }}
          >
            {text}
          </Button>
        ))}
      </nav>
    </Sheet>
  );
}
