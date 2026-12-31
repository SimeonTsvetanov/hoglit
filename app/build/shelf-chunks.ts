// How the files of the shelf (app/src/features/library/) are put together: what the first screen needs, what a book on the shelf
// needs, and what comes when it is opened. A file that no list names comes with the first screen.

/** Only a shelf with a book on it needs them. The first visit has none. */
const WITH_A_BOOK = [
  "book-cover",
  "book-state",
  "cover-marks",
  "more-button",
  "use-search",
  "use-growing-count",
  "when-near",
  "use-cover-picture",
  "write-length",
  "paw",
  "cover-button",
  "books-on-shelf",
  "book-grid",
  "book-to-continue",
  "planks",
  "plank",
  "shelf-place",
  "paper-tile",
  "wish-button",
  "shelf-search-field",
];

/** The sheets that the shelves open, and what is seldom said on them. */
const WHEN_ASKED = [
  "pick-book-sheet",
  "finished-book-sheet",
  "wishes-sheet",
  "year-goal-sheet",
  "choose-shelf",
  "fly-cover",
  "goal-line",
  "lengths",
  "year-goal",
  "write-age",
  "paws",
  "opinion-line",
  "shelf-choice",
  "pick-button",
  "spine",
  "finished-plank",
  "import-answers",
  "reading-state",
  "silence-recording",
  "import-line",
  "missing-book",
  "own-planks",
  "missing-own-shelf",
  "own-shelves",
  "own-shelves-row",
  "own-shelf-sheet",
  "own-shelf-books",
  "choose-own-shelf-sheet",
  "fill-own-shelf-sheet",
  "choice-row",
  "mini-cover",
  "name-form",
  "removal-note",
  "shared-alert",
];

/** Files of their own: another module or the manifest asks for each. */
const ALONE = [
  "module",
  "words",
  "hear-events",
  "has-book",
  "menu-sheet",
  "book-sheet",
  "book-rows",
  "removal-alert",
  "space-section",
  "folder-section",
  "take-off-shelf",
  "close-recording",
];

/** Fits the files of the shelf with these names. */
const filesOf = (names: readonly string[]): string =>
  String.raw`\/features\/library\/(ui\/)?(${names.join("|")})\.tsx?$`;

/**
 * The shelf with all that its own files share with the menu, the sheet of a book and the hedgehog: the shelf is always there
 * before them, and apart these files of a few lines weigh more.
 */
const SHELF = {
  name: "shelf",
  includeDependenciesRecursively: false,
  test: new RegExp(
    String.raw`\/src\/(text\/folded-text|library\/(shelf|shelves|own-shelves|shelf-search))\.ts$|` +
      String.raw`\/features\/library\/(?!(ui\/)?(${[...WITH_A_BOOK, ...WHEN_ASKED, ...ALONE].join("|")})\.).*\.tsx?$`,
  ),
};

/** What a shelf with a book on it needs, with the field that searches it and the covers that the app draws. */
const SHELF_BOOKS = {
  name: "shelf-books",
  includeDependenciesRecursively: false,
  test: new RegExp(
    String.raw`\/shell\/look\/(ui\/search-field\.tsx|(ui\/)?drawn-cover\.tsx?)$|${filesOf(WITH_A_BOOK)}`,
  ),
};

/** What the shelves open. It comes as one file with the first of them. */
const SHELF_SHEETS = {
  name: "shelf-sheets",
  includeDependenciesRecursively: false,
  test: new RegExp(String.raw`${filesOf(WHEN_ASKED)}|\/core\/src\/library\/pick-book\.ts$`),
};

/** The groups of the shelf, for the settings of the build. */
export const SHELF_CHUNKS = [SHELF, SHELF_BOOKS, SHELF_SHEETS];

/** All files that come after the first visit, however the build has named them. */
export const SHELF_LATER_FILES =
  /^\/assets\/(book-sheet|removal-alert|take-off-shelf|shelf-sheets|shelf-books|books-on-shelf|planks|(pick-book|finished-book|wishes|year-goal|own-shelf|choose-own-shelf|fill-own-shelf)-sheet|plank|own-planks|own-shelves|choice-row|choose-shelf|fly-cover|goal-line|pick-button|finished-plank|paws|removal-note|shared-alert|reading-state)-/;
