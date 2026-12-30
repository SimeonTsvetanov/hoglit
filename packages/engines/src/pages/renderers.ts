// The second door of engine.pages, imported as "@app/engines/pages/renderers": what another renderer does in the same way, so that a turn
// feels the same in every book. Whoever imports it is loaded with a book, and not with the first screen.
export { readChapterText } from "./chapter-text.ts";
export { createQueue } from "./in-turn.ts";
export { widestOnRoll } from "./page-margins.ts";
export { createRollScroller, type RollScroller } from "./roll/roll-scroller.ts";
export { slideFrom } from "./slide-from.ts";
export { beginSwipe, STILL_A_TAP, type Swipe } from "./swipe.ts";
