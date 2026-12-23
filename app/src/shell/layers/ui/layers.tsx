// Draws the open screens on the pages of the window.
import type { Failure, ModuleContext } from "@app/core/contracts";
import type { CSSProperties, ReactNode } from "react";
import { type Pages, usePages } from "../../panes/index.ts";
import { useRunningModules } from "../../registry/index.ts";
import { HOME_SCREENS, useOpenScreens } from "../address.ts";
import { CurrentScreenContext } from "../current-screen.ts";
import { layOutScreens, type ScreenPage } from "../lay-out-screens.ts";
import { findScreen } from "../screen-list.ts";
import { useScreenFocus } from "../use-screen-focus.ts";
import { BackgroundFailures } from "./background-failures.tsx";
import { Part } from "./part.tsx";
import { FailedScreen, LoadingScreen } from "./screen-stand-ins.tsx";

/** Says where a page stands. The hinge is measured from the left in every language, and so is this. */
function placeOf(page: ScreenPage, [first, last = first]: Pages): CSSProperties {
  const from = page === "right" ? last : first;
  const to = page === "left" ? first : last;
  return { left: from.start, width: to.start + to.width - from.start };
}

/** Says where on its page the stand-in of a screen stands: on the right one of a screen that has both. */
function placeOfStandIn(page: ScreenPage, [first, last = first]: Pages): CSSProperties {
  return { marginLeft: page === "both" ? last.start - first.start : 0 };
}

interface LayersProps {
  /** The context of `shell.layers`. */
  readonly context: ModuleContext;
  /** What could not be read at the start, and what went wrong in the background since. */
  readonly failures: readonly Failure[];
}

/** Draws the home screens, what is open over them, and above all of it the failures that belong to no screen. */
export function Layers({ context, failures }: LayersProps): ReactNode {
  const pages = usePages(context.contextOf("shell.panes"));
  const running = useRunningModules();
  const open = useOpenScreens();
  const home = HOME_SCREENS.filter((name) => !open.names.includes(name));
  const names = [...home, ...open.names].filter((name) => findScreen(name, running) !== undefined);
  const shown = layOutScreens(names, pages.length);
  const { returnFocus, ...focusProps } = useScreenFocus(shown, open.newest);
  const top = names.at(-1);
  const newest = names.find((name) => name === open.newest) ?? top;
  const notesPage = pages.length === 1 ? "only" : "right";
  return (
    <div className="layers">
      <BackgroundFailures
        failures={failures}
        page={notesPage}
        place={placeOf(notesPage, pages)}
        onClose={returnFocus}
      />
      <main className="layers-pages" data-pages={pages.length} {...focusProps}>
        {shown.map(({ name, page, isCovered }) => {
          const found = findScreen(name, running);
          const standInPlace = placeOfStandIn(page, pages);
          return (
            // A key of its own and no parent per page: a screen that changes its page when a Fold closes stays the same
            // element, with its scrolling, its focus and what was typed into it.
            <div
              key={name}
              className="layers-page"
              data-screen={name}
              data-page={page}
              inert={isCovered}
              style={placeOf(page, pages)}
            >
              <CurrentScreenContext
                value={{ name, isTop: name === top, takesFocus: name === newest }}
              >
                {found && (
                  <Part
                    {...found}
                    whileLoading={<LoadingScreen place={standInPlace} />}
                    frameNote={(note) => <FailedScreen place={standInPlace}>{note}</FailedScreen>}
                  />
                )}
              </CurrentScreenContext>
            </div>
          );
        })}
      </main>
    </div>
  );
}
