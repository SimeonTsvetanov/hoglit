// The menu: the one place that leads to every other. Each feature brings its own row, so this sheet names none. Below the rows
// stand the few settings that one changes often, such as the language.
import type { MenuPlace } from "@app/core/contracts";
import { filesPort } from "@app/platform/files";
import { Fragment, type ReactNode } from "react";
import { useCanImport } from "../../../shell/import/index.ts";
import {
  closeScreen,
  listMenuSettings,
  openScreen,
  Part,
  type PartProps,
  Sheet,
  useHasScreen,
  useHasLeftHome,
  useMenuRows,
} from "../../../shell/layers/index.ts";
import { Icon, type IconName } from "../../../shell/look/index.ts";
import { useRunningModules } from "../../../shell/registry/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { pickBooks } from "../pick-books.ts";
import { libraryWords } from "../words.ts";
import { CompanionCorner } from "./companion-corner.tsx";
import "./menu-sheet.css";

/** The drawing before each row, by its place. */
const ICON_OF = {
  reading: "book",
  room: "room",
  growth: "hedgehog",
  shelf: "shelf",
  notes: "notes",
  voices: "voices",
  settings: "settings",
  help: "help",
  about: "info",
} as const satisfies Record<MenuPlace, IconName>;

/** Shows a row for each screen. The menu closes before the screen opens, so Back leads past it. */
export function MenuSheet({ context }: PartProps): ReactNode {
  const say = useWords(libraryWords);
  const canImport = useCanImport();
  const hasScreen = useHasScreen("companion.home");
  const hasCompanion = !useHasLeftHome() && hasScreen; // beside a hinge it stands on the left page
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
        {rows.map(({ opens, place, text }) => (
          <Fragment key={opens}>
            <MenuRow
              icon={ICON_OF[place]}
              text={text}
              leadsOn
              onPress={() => {
                openScreen(opens);
              }}
            />
            {place === "shelf" && canImport && (
              <MenuRow
                icon="add"
                text={say("shelf.add")}
                onPress={() => void pickBooks(context.bodyOf(filesPort))}
              />
            )}
          </Fragment>
        ))}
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
