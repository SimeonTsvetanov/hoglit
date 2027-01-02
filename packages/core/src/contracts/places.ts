// The orders of the two lists that features fill together: the sections of Settings and the rows of the menu. A manifest names
// the place, so neither the list of modules nor the screen that draws the list decides an order.

/**
 * The places of the sections in Settings, from top to bottom (`docs/DECISIONS.md`, W5). What the space takes and what is kept
 * come behind them: one looks there more often than one changes something. A place that no module has takes no room.
 */
export const SETTINGS_PLACES = [
  "look",
  "goal",
  "reminder",
  "numbers",
  "reading",
  "dictionaries",
  "e-ink",
  "language",
  "install",
  "profile",
  "backup",
  "space",
  "privacy",
] as const;

/** Names the place of a section in Settings. */
export type SettingsPlace = (typeof SETTINGS_PLACES)[number];

/**
 * The places of the rows in the menu, from top to bottom (`docs/SPEC.md`, CF-4). Each group stands on a plate of its own: the
 * books, what one sets, the hedgehog with the rarer things, and what explains the app. A row comes with its feature.
 */
export const MENU_GROUPS = [
  ["shelf", "free", "reading", "notes"],
  ["settings", "profile"],
  ["room", "growth", "rewards", "voices", "convert"],
  ["help", "about"],
] as const;

/** Names the place of a row in the menu. */
export type MenuPlace = (typeof MENU_GROUPS)[number][number];
