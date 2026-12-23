// Draws the open screens on the pages of the window.
import type { Failure, ModuleContext } from "@app/core/contracts";
import type { CSSProperties, ReactNode } from "react";
import { type Pages, usePages } from "../../panes/index.ts";
import { type AppModule, useRunningModules } from "../../registry/index.ts";
import { closeMissingBookNote, useOpenScreens } from "../address.ts";
import { CurrentScreenContext } from "../current-screen.ts";
import { useDoubleTapGuard } from "../double-tap.ts";
import type { ScreenName } from "../feature.ts";
import { layerOf, layOutScreens, type ScreenPage } from "../lay-out-screens.ts";
import { type OpenScreen, writeScreen } from "../open-screen.ts";
import { findScreen, HOME_SCREENS } from "../screen-list.ts";
import { useScreenFocus } from "../use-screen-focus.ts";
import { BackgroundFailures } from "./background-failures.tsx";
import { MissingBookNote } from "./missing-book-note.tsx";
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

/** Lists the home screens and what is open over them, without what has no module any more. */
function listDrawn(
  open: readonly OpenScreen[],
  running: readonly AppModule[],
): readonly OpenScreen[] {
  const isOpen = (name: ScreenName): boolean => open.some((screen) => screen.name === name);
  const home = HOME_SCREENS.filter((name) => !isOpen(name)).map((name) => ({ name }));
  return [...home, ...open].filter(({ name }) => findScreen(name, running) !== undefined);
}

interface LayersProps {
  /** The context of `shell.layers`. */
  readonly context: ModuleContext;
  /** What could not be read at the start, and what went wrong in the background since. */
  readonly failures: readonly Failure[];
}

/** Draws the home screens, what is open over them, and above all of it what the reader has to be told. */
export function Layers({ context, failures }: LayersProps): ReactNode {
  const pages = usePages(context.contextOf("shell.panes"));
  const running = useRunningModules();
  const open = useOpenScreens();
  const shown = layOutScreens(listDrawn(open.screens, running), pages.length);
  const { returnFocus, ...focusProps } = useScreenFocus(shown, open.newest);
  const guardedPresses = useDoubleTapGuard();
  const top = shown.at(-1)?.name;
  const newest = shown.find(({ name }) => name === open.newest)?.name ?? top;
  const notesPage = pages.length === 1 ? "only" : "right";
  const notes = {
    page: notesPage,
    place: placeOf(notesPage, pages),
    isCovered: top !== undefined && layerOf(top) === "alert",
  } as const;
  return (
    <div className="layers" {...guardedPresses}>
      <BackgroundFailures {...notes} failures={failures} onClose={returnFocus} />
      <MissingBookNote
        {...notes}
        isShown={open.isBookMissing}
        onClose={() => {
          returnFocus();
          closeMissingBookNote();
        }}
      />
      <main className="layers-pages" data-pages={pages.length} {...focusProps}>
        {shown.map(({ name, bookId, page, isCovered }) => {
          const found = findScreen(name, running);
          const standInPlace = placeOfStandIn(page, pages);
          return (
            // A key of its own and no parent per page: a screen that changes its page when a Fold closes stays the same
            // element, with its scrolling, its focus and what was typed into it. For another book it is a new one: nothing
            // that belongs to the one before may stay behind.
            <div
              key={writeScreen({ name, bookId })}
              className="layers-page"
              data-screen={name}
              data-page={page}
              inert={isCovered}
              style={placeOf(page, pages)}
            >
              <CurrentScreenContext
                value={{ name, bookId, isTop: name === top, takesFocus: name === newest }}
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
