// The lint rules behind "nothing else in the app can delete a fact": who may ask for the port that deletes, and who may start
// "Delete my reading history". eslint.config.js takes them; scripts/lint.test.ts tries them.

/** Facts are only ever added (docs/ARCHITECTURE.md §5, "Rules"), and this is the one way around it. */
const NO_ERASER = {
  // Any door and not only that of the storage, whose own files call it "./index.ts".
  regex: String.raw`^@app/platform/storage$|(^|/)(index|eraser-port)\.ts$`,
  importNames: ["eraserPort"],
  message:
    "Facts are only added: correct one with a newer fact. Only app/src/shell/recorder/delete-history.ts deletes them, remove-by-hand.ts beside it what a reader takes back, and platform.profile what was deleted on another device.",
};
/** It asks nobody. The question that says what goes and what stays belongs to the one screen that may call it. */
const NO_SILENT_DELETION = {
  regex: String.raw`(^|/)(index|delete-history)\.ts$`,
  importNames: ["deleteHistory"],
  message:
    'Open the question instead, openScreen("alert.delete-history"): it says what goes and what stays, and deletes only then.',
};
/**
 * `no-restricted-imports` reads only the imports at the top of a file. A later import of these doors would hand out the
 * deletion of facts without lint seeing it (NO_ERASER and NO_SILENT_DELETION).
 */
export const NO_LATER_DELETION = {
  selector: String.raw`ImportExpression[source.value=/^@app\/platform\/storage$|(^\.|recorder|storage)\/index\.ts$|(^|\/)(eraser-port|delete-history)\.ts$/]`,
  message:
    "Import this at the top of the file: only there does lint see who asks for the deletion of facts.",
};

/**
 * Returns the settings that refuse both imports to everybody but the files named here.
 *
 * @param {{ readonly ignores: readonly string[] }} options - The files of tests, which delete what they have made up.
 */
export const deletionBlocks = ({ ignores }) => [
  {
    files: ["app/src/**/*.{ts,tsx}", "packages/{engines,platform}/src/**/*.ts"],
    ignores: [
      ...ignores,
      "packages/platform/src/storage/index.ts", // gives the port away
      "app/src/start-app.ts", // gives the port its body
      // What the reader has deleted on another device goes here too.
      "packages/platform/src/profile/open-profile.ts",
      "app/src/shell/recorder/{delete-history,remove-by-hand,index}.ts",
      "app/src/features/help/deletion.ts",
    ],
    rules: {
      "no-restricted-imports": ["error", { patterns: [NO_ERASER, NO_SILENT_DELETION] }],
    },
  },
  {
    // Whoever gives the port its body has no reason to delete.
    files: ["app/src/start-app.ts"],
    rules: { "no-restricted-imports": ["error", { patterns: [NO_SILENT_DELETION] }] },
  },
  {
    // The one that may call the deletion may still not make one of its own.
    files: ["app/src/shell/recorder/index.ts", "app/src/features/help/deletion.ts"],
    rules: { "no-restricted-imports": ["error", { patterns: [NO_ERASER] }] },
  },
];
