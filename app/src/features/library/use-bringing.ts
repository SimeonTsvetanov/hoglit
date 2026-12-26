// Lets the hedgehog bring the books that the reader has chosen, in a window over the shelf.
import { useEffect } from "react";
import { useUnderWay } from "../../shell/import/index.ts";
import { openScreen, useHasScreen } from "../../shell/layers/index.ts";

/** Below that a book is there before a window would be. */
const WORTH_A_WINDOW_MS = 400;

/** Opens the window once for each import that takes a moment. Without the module of the hedgehog there is only the line. */
export function useBringing(): void {
  const hasWindow = useHasScreen("alert.bringing");
  const underWay = useUnderWay();
  const isAwaited = hasWindow && underWay.state === "coming" && !underWay.isUnasked;
  useEffect(() => {
    if (!isAwaited) return;
    const waiting = setTimeout(() => {
      openScreen("alert.bringing");
    }, WORTH_A_WINDOW_MS);
    return () => {
      clearTimeout(waiting);
    };
  }, [isAwaited]);
}
