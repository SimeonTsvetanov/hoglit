// Where the things of the room lead. A way to a screen that this build does not have is `undefined`, and its button is not drawn.
import { useCanOpenTexts } from "../../../../shell/import/index.ts";
import {
  closeScreen,
  openScreen,
  type ScreenName,
  useHasScreen,
  useHasTwoPages,
} from "../../../../shell/layers/index.ts";

type Way = (() => void) | undefined;

/** The ways out of the room. */
export interface Ways {
  /** Whether a screen opens beside the room and not over it. */
  readonly isBeside: boolean;
  readonly shelf: () => void;
  readonly month: Way;
  readonly year: Way;
  readonly growth: Way;
  readonly read: ((bookId: string) => void) | undefined;
  readonly listen: ((bookId: string) => void) | undefined;
}

/** The month and the year are two parts of one screen. */
const MONTH: ScreenName = "main.stats";
const GROWTH: ScreenName = "main.growth";

/** Finds out which screens there are. */
export function useWays(): Ways {
  const isBeside = useHasTwoPages();
  const hasMonth = useHasScreen(MONTH);
  const hasGrowth = useHasScreen(GROWTH);
  const hasReader = useHasScreen("full.reader");
  const canOpenTexts = useCanOpenTexts();
  const hasPlayer = useHasScreen("full.player");
  const wayTo = (name: ScreenName) => () => {
    openScreen(name);
  };
  const wayInto = (name: ScreenName) => (bookId: string) => {
    openScreen(name, { bookId });
  };
  return {
    isBeside,
    shelf: () => {
      if (isBeside) {
        openScreen("main.shelf");
        return;
      }
      // The shelf lies below everything on the only page there is, so what lies over it goes.
      closeScreen("companion.room");
      closeScreen("companion.home");
    },
    month: hasMonth ? wayTo(MONTH) : undefined,
    year: hasMonth ? wayTo(MONTH) : undefined,
    growth: hasGrowth ? wayTo(GROWTH) : undefined,
    read: hasReader && canOpenTexts ? wayInto("full.reader") : undefined,
    listen: hasPlayer ? wayInto("full.player") : undefined,
  };
}
