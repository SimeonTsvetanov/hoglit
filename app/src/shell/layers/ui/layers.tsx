// Draws the open screens on the pages of the window.
import type { Failure, ModuleContext } from "@app/core/contracts";
import { type CSSProperties, type ReactNode, useEffect } from "react";
import { endStart } from "../../motion/index.ts";
import { type Pages, useIsSwapped, usePages } from "../../panes/index.ts";
import { type AppModule, useRunningModules } from "../../registry/index.ts";
import { useOpenScreens } from "../address.ts";
import type { NewVersion } from "../app-versions.ts";
import { useBar } from "../bar.ts";
import { type CurrentScreen, CurrentScreenContext, type Spread } from "../current-screen.ts";
import { useDoubleTapGuard } from "../double-tap.ts";
import { needsBook, type ScreenName } from "../feature.ts";
import { letSheetSink } from "../leaving-sheet.ts";
import { layerOf, layOutScreens, pageOfNotes, type ScreenPage } from "../lay-out-screens.ts";
import { keyOf, type OpenScreen } from "../open-screen.ts";
import { findScreen, HOME_SCREENS, LEFT_HOME } from "../screen-list.ts";
import { useScreenFocus } from "../use-screen-focus.ts";
import { BottomBar } from "./bottom-bar.tsx";
import { ShellNotes } from "./shell-notes.tsx";
import { Part } from "./part.tsx";
import { FailedScreen, LoadingScreen } from "./screen-stand-ins.tsx";

/** Where a screen stands, and where in a screen that has both pages the right one begins, for its style files. */
interface Place extends CSSProperties {
  readonly "--right-page": string;
}

/** The whole window. What stands in it keeps its own lines short: `--screen-edge` in layers.css. */
const WHOLE: Place = { left: 0, width: "100%", "--right-page": "0px" };

/** Says where a page stands. The hinge is measured from the left in every language, and so is this. */
function placeOf(page: ScreenPage, [first, last = first]: Pages, isDivided: boolean): Place {
  if (!isDivided && (page === "both" || page === "only")) return WHOLE;
  const from = page === "right" ? last : first;
  const to = page === "left" ? first : last;
  return {
    left: from.start,
    width: to.start + to.width - from.start,
    "--right-page": `${String(last.start - first.start)}px`,
  };
}

/** Says where on its page the stand-in of a screen stands: on the right one of a screen that has both. */
function placeOfStandIn(
  page: ScreenPage,
  [first, last = first]: Pages,
  isDivided: boolean,
): CSSProperties {
  return { marginLeft: page === "both" && isDivided ? last.start - first.start : 0 };
}

/** Says how a screen that has both pages is divided. */
function spreadOf(page: ScreenPage, [first, last]: Pages, hasHinge: boolean): Spread | undefined {
  if (page !== "both" || last === undefined) return undefined;
  const between = last.start - (first.start + first.width);
  return { left: first.width, between, right: last.width, hasHinge };
}

/** Tells whether a screen belongs to the module that chooses the first one. A beginning stands alone, without the left home. */
function isBeginning(name: ScreenName, running: readonly AppModule[]): boolean {
  const of = findScreen(name, running)?.of;
  return of !== undefined && "slots" in of && of.slots["app.opening"] !== undefined;
}

/** Lists the home screens and what is open over them, without what has no module any more. */
function listDrawn(
  open: readonly OpenScreen[],
  running: readonly AppModule[],
  hasLeftPage: boolean,
): readonly OpenScreen[] {
  const isOpen = (name: ScreenName): boolean => open.some((screen) => screen.name === name);
  const hasLeftHome = hasLeftPage && !open.some(({ name }) => isBeginning(name, running));
  const homes = [...(hasLeftHome ? [LEFT_HOME] : []), ...HOME_SCREENS];
  const home = homes.filter((name) => !isOpen(name)).map((name) => ({ name }));
  return [...home, ...open].filter(({ name }) => findScreen(name, running) !== undefined);
}

interface LayersProps {
  /** The context of `shell.layers`. */
  readonly context: ModuleContext;
  /** What could not be read at the start, and what went wrong in the background since. */
  readonly failures: readonly Failure[];
  readonly newVersion: NewVersion;
}

/** Uncovers any other screen than a home screen as soon as it is drawn: nobody greets the reader there. */
function useUncovered(open: readonly OpenScreen[]): void {
  const isAway = open.some(({ name }) => !HOME_SCREENS.includes(name));
  useEffect(() => {
    if (isAway) endStart();
  }, [isAway]);
}

/** Draws the home screens, what is open over them, and above all of it what the reader has to be told. */
export function Layers({ context, failures, newVersion }: LayersProps): ReactNode {
  const { pages, hasHinge, isDivided } = usePages(context.contextOf("shell.panes"));
  const isSwapped = useIsSwapped();
  const running = useRunningModules();
  const open = useOpenScreens();
  useUncovered(open.screens);
  const hasLeftHome = isDivided && pages.length === 2;
  const shown = layOutScreens(
    listDrawn(open.screens, running, hasLeftHome),
    pages.length,
    isSwapped,
    !isDivided,
  );
  const { returnFocus, ...focusProps } = useScreenFocus(shown, open.newest);
  const guardedPresses = useDoubleTapGuard();
  const top = shown.at(-1)?.name;
  const newest = shown.find(({ name }) => name === open.newest)?.name ?? top;
  const notesPage = pageOfNotes(pages.length, isSwapped, !isDivided);
  const isReading = shown.some(({ name }) => needsBook(name));
  const isAlert = top !== undefined && layerOf(top) === "alert";
  const bar = useBar();
  const hasBar = (page: ScreenPage): boolean =>
    bar !== undefined && !isReading && page === notesPage;
  return (
    <div className="layers" data-reading={isReading || undefined} {...guardedPresses}>
      <ShellNotes
        page={notesPage}
        place={placeOf(notesPage, pages, isDivided)}
        isCovered={isAlert}
        isReading={isReading}
        failures={failures}
        newVersion={newVersion}
        returnFocus={returnFocus}
      />
      <main className="layers-pages" data-pages={pages.length} {...focusProps}>
        {shown.map((screen) => (
          // A key of its own and no parent per page: a screen that changes its page when a Fold closes stays the same
          // element, with its scrolling, its focus and what was typed into it. For another book it is a new one: nothing
          // that belongs to the one before may stay behind.
          <ScreenOnPage
            key={keyOf(screen)}
            screen={screen}
            pages={pages}
            hasHinge={hasHinge}
            isDivided={isDivided}
            isTop={screen.name === top}
            takesFocus={screen.name === newest}
            hasBar={hasBar(screen.page)}
          />
        ))}
      </main>
      {bar && (
        <BottomBar
          bar={bar}
          place={placeOf(notesPage, pages, isDivided)}
          isHidden={isReading}
          isCovered={isAlert}
          returnFocus={returnFocus}
        />
      )}
    </div>
  );
}

interface ScreenOnPageProps extends Pick<CurrentScreen, "isTop" | "takesFocus"> {
  readonly screen: ReturnType<typeof layOutScreens>[number];
  readonly pages: Pages;
  readonly hasHinge: boolean;
  readonly isDivided: boolean;
  /** Whether the bar stands below it. */
  readonly hasBar: boolean;
}

/** Draws one screen where it stands in the window, and tells its parts what they can ask for (current-screen.ts). */
function ScreenOnPage({
  screen: { name, bookId, page, isCovered },
  pages,
  hasHinge,
  isDivided,
  isTop,
  takesFocus,
  hasBar,
}: ScreenOnPageProps): ReactNode {
  const found = findScreen(name, useRunningModules());
  const standInPlace = placeOfStandIn(page, pages, isDivided);
  const hasTwoPages = pages.length === 2;
  const hasLeftHome = isDivided && hasTwoPages;
  const spread = spreadOf(page, pages, hasHinge);
  return (
    <div
      ref={layerOf(name) === "sheet" ? letSheetSink : undefined}
      className="layers-page"
      data-screen={name}
      data-page={page}
      data-hinge={spread && isDivided}
      data-bar={hasBar || undefined}
      inert={isCovered}
      style={placeOf(page, pages, isDivided)}
    >
      <CurrentScreenContext
        value={{ name, bookId, isTop, takesFocus, hasTwoPages, hasLeftHome, spread }}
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
}
