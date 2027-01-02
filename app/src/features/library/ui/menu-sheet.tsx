// The menu: the one place that leads to every other. Each feature brings its own row, so this sheet names none. Below the rows
// stand the few settings that one changes often, such as the language.
import { MENU_GROUPS, type MenuPlace } from "@app/core/contracts";
import { filesPort } from "@app/platform/files";
import type { ReactNode } from "react";
import { useCanImport } from "../../../shell/import/index.ts";
import {
  closeScreen,
  listMenuSettings,
  type MenuRow as MenuRowOfModule,
  openScreen,
  Part,
  type PartProps,
  Sheet,
  useMenuRows,
} from "../../../shell/layers/index.ts";
import { Icon, type IconName } from "../../../shell/look/index.ts";
import { useRunningModules } from "../../../shell/registry/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { pickBooks } from "../pick-books.ts";
import { libraryWords } from "../words.ts";
import { CompanionCorner, useHasCompanion } from "./companion-corner.tsx";
import { GIFT, TURN } from "./drawings.ts";
import "./menu-sheet.css";

/** A medal on its ribbon. */
const MEDAL =
  "M12 9.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11zM12 12.8l.8 1.6 1.7.2-1.2 1.2.3 1.7-1.6-.8-1.6.8.3-1.7-1.2-1.2 1.7-.2zM9 10.3L5.5 3.5h4.5l2 4 2-4h4.5L15 10.3";

/** A head and its shoulders. */
const PERSON = "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4.5 20.5c0-3.6 3.2-5.5 7.5-5.5s7.5 1.9 7.5 5.5";

/** The drawing before each row, by its place. */
const ICON_OF = {
  reading: "book",
  room: "room",
  growth: "hedgehog",
  rewards: MEDAL,
  shelf: "shelf",
  free: GIFT,
  notes: "notes",
  voices: "voices",
  convert: TURN,
  profile: PERSON,
  settings: "settings",
  help: "help",
  about: "info",
} as const satisfies Record<MenuPlace, IconName>;

/** Shows a row for each screen. The menu closes before the screen opens, so Back leads past it. */
export function MenuSheet({ context }: PartProps): ReactNode {
  const say = useWords(libraryWords);
  const hasCompanion = useHasCompanion();
  // The hedgehog stands on top of the menu and is the way to its screen: a row for that would say it twice.
  const rows = useMenuRows().filter(({ place }) => place !== "growth");
  const settings = listMenuSettings(useRunningModules());
  return (
    <Sheet
      title={say("shelf.menu")}
      isTall
      crown={hasCompanion ? <CompanionCorner slot="menu.companion" /> : undefined}
    >
      <nav className="library-menu" aria-label={say("shelf.menu")}>
        {MENU_GROUPS.map((group) => {
          const own = rows.filter(({ place }) => group.some((one) => one === place));
          return (
            own.length > 0 && (
              <div key={group[0]} className="library-menu-group">
                {own.map((row) => (
                  <RowOfPlace key={row.opens} context={context} row={row} />
                ))}
              </div>
            )
          );
        })}
      </nav>
      {rows.length > 0 && (
        <div className="library-menu-settings">
          {settings.map(({ of, place, load }) => (
            // Its place is kept free while it loads, so that no row moves under the finger.
            <div key={of.id} className="library-menu-setting" data-place={place}>
              <Part of={of} load={load} />
            </div>
          ))}
        </div>
      )}
    </Sheet>
  );
}

/** The menu lies over the shelf, so a row that leads there would only put the menu away, as its X does: there one adds a book. */
function RowOfPlace({
  context,
  row: { opens, place, text },
}: PartProps & { readonly row: MenuRowOfModule }): ReactNode {
  const say = useWords(libraryWords);
  const canImport = useCanImport();
  if (place === "shelf") {
    return (
      canImport && (
        <MenuRow
          icon="add"
          text={say("shelf.add")}
          onPress={() => void pickBooks(context.bodyOf(filesPort))}
        />
      )
    );
  }
  return (
    <MenuRow
      icon={ICON_OF[place]}
      text={text}
      leadsOn
      onPress={() => {
        openScreen(opens);
      }}
    />
  );
}

interface MenuRowProps {
  readonly icon: IconName;
  readonly text: string;
  /** Whether another screen opens: a small arrow says so. */
  readonly leadsOn?: boolean;
  readonly onPress: () => void;
}

function MenuRow({ icon, text, leadsOn = false, onPress }: MenuRowProps): ReactNode {
  return (
    <button
      type="button"
      className="library-menu-row"
      onClick={() => {
        closeScreen("sheet.menu");
        onPress();
      }}
    >
      <span className="library-menu-icon">
        <Icon name={icon} />
      </span>
      <span className="library-menu-text">{text}</span>
      {leadsOn && <Icon name="onward" />}
    </button>
  );
}
