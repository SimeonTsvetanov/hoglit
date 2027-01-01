// The files of Settings: everybody gets them behind the first screen, in one piece.

/**
 * The screen Settings with the sections that every module adds to it: it shows all of them at once. The language is asked on the
 * first screen of all, and the section of the reader brings the reader with it: both stay apart, or the first screen would load everything.
 */
export const SETTINGS = {
  name: "settings",
  includeDependenciesRecursively: false,
  test: /\/features\/(settings\/ui\/.*|help\/(deletion|ui\/history-deletion)|\w+\/ui\/(?!folder|language|reading|profile)\w+-section)\.tsx?$|\/shell\/look\/ui\/(?!folder)\w+-section\.tsx$/,
};

/** Every section but those that {@link SETTINGS} leaves out, so that a new one is here by itself, and what the reminder shares with its own. */
export const SETTINGS_FILES =
  /^\/assets\/(settings|settings-screen|reminder|plan-anew|(?!folder|language|reading)[a-z]+(-[a-z]+)*-section)-[\w-]{7}\.(js|css)$/;

/** What the section of the reminder shares with what reminds. */
export const REMINDER = {
  name: "reminder",
  includeDependenciesRecursively: false,
  test: /\/features\/reminder\/(reminder-choice|messages\/message-words)\.ts$/,
};
