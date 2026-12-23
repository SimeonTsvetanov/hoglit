// ESLint flat config: the promises of docs/PLAN.md §2 and §6 that a linter can keep. Formatting is Prettier's job.
// Rules between layers and between modules are the work of scripts/structure.
// The promises that a comment or a type package could switch off without a sound are tested in scripts/lint.test.ts.
import { builtinModules } from "node:module";
import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";

/** Files whose tool requires `export default`. */
const TOOL_CONFIG_FILES = ["**/*.config.{js,ts}"];
/** Tests read best as long `describe` blocks; the size limits apply to source only. */
const TEST_FILES = ["**/*.test.{ts,tsx}", "**/*.spec.ts", "tests/**"];
/**
 * Files that are wrong on purpose, for the structure check to refuse. They import what does not exist or may not
 * be imported, so they belong to no TypeScript project, and lint, which needs one, cannot read them.
 */
const BROKEN_ON_PURPOSE = ["tests/structure/*.fixture.ts"];
/** Plain JavaScript run by Node: root configs, the repository's scripts and the module plan under docs/. */
const SCRIPT_FILES = ["*.{js,mjs}", "scripts/**/*.{js,mjs}", "docs/**/*.{js,mjs}"];

/** `export *` gives away names nobody chose to give away. */
const NO_STAR_EXPORT = {
  selector: "ExportAllDeclaration",
  message: 'Name what others may use: export { one, two } from "./file.ts".',
};
const NO_DEFAULT_EXPORT = {
  selector: "ExportDefaultDeclaration",
  message: "Use a named export: a name can be searched and renamed, a default export cannot.",
};

const CORE_ONLY_CALCULATES =
  "Core only calculates, without the browser and without Node: let the value arrive as an argument.";
/** `declare const fetch: …` turns the browser's name into one of our own, for lint and for the compiler. */
const NO_DECLARED_NAME = { selector: "[declare=true]", message: CORE_ONLY_CALCULATES };
/** `no-restricted-imports` reads only the imports at the top of a file. */
const NO_LATER_IMPORT = {
  selector: "ImportExpression",
  message:
    "Import at the top of the file: a later import could bring Node into core without lint seeing it.",
};

/**
 * All of `Date`, not only the calls that read the clock: the day and the hour of `new Date(value)` depend on the time
 * zone of the device, so the same facts would give other numbers on another phone. The type is refused as well, because
 * a `Date` that arrives as an argument gives the same day and hour.
 */
const NO_CLOCK =
  "Core reads no clock and no time zone: let the moment arrive as a number or an ISO text, " +
  "or as the day it falls on for the reader.";

const HTML_SINK =
  "This turns text into HTML, so a book or a note could run code: use textContent or build elements.";
const NO_HTML_SINKS = [
  ...["innerHTML", "outerHTML", "insertAdjacentHTML", "srcdoc"].map((property) => ({
    property,
    message: HTML_SINK,
  })),
  ...["write", "writeln"].map((property) => ({
    object: "document",
    property,
    message: HTML_SINK,
  })),
];

export default defineConfig(
  { ignores: ["**/dist/**", "**/.tsbuild/**", "coverage/**", ...BROKEN_ON_PURPOSE] },
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      // Each file is linted with the tsconfig.json of its own layer.
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      // Types and imports
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/switch-exhaustiveness-check": "error",
      "@typescript-eslint/consistent-type-assertions": [
        "error",
        { assertionStyle: "as", objectLiteralTypeAssertions: "never" },
      ],
      "@typescript-eslint/explicit-module-boundary-types": "error",
      "no-restricted-syntax": ["error", NO_STAR_EXPORT, NO_DEFAULT_EXPORT],
      // A comment must not add types to a package behind the back of its tsconfig.json: "lib" and "types" stand there.
      "@typescript-eslint/triple-slash-reference": [
        "error",
        { lib: "never", path: "never", types: "never" },
      ],
      // Clarity
      eqeqeq: ["error", "always", { null: "ignore" }],
      curly: ["error", "multi-line"],
      "no-nested-ternary": "error",
      "prefer-template": "error",
      "max-depth": ["error", 3],
      "max-lines-per-function": ["error", { max: 60, skipBlankLines: true, skipComments: true }],
      "max-lines": ["error", { max: 300, skipBlankLines: true, skipComments: true }],
      "no-console": ["error", { allow: ["warn", "error"] }],
      // Security: no way to turn text into code or HTML
      "no-eval": "error",
      "no-new-func": "error",
      "no-script-url": "error",
      "no-restricted-properties": ["error", ...NO_HTML_SINKS],
      // Naming; object keys stay free for word keys, headers and JSON shapes
      "@typescript-eslint/naming-convention": [
        "error",
        { selector: "default", format: ["camelCase"], leadingUnderscore: "allow" },
        { selector: "import", format: null },
        { selector: "variable", format: ["camelCase", "UPPER_CASE", "PascalCase"] },
        { selector: "function", format: ["camelCase", "PascalCase"] },
        { selector: "typeLike", format: ["PascalCase"] },
        { selector: "enumMember", format: ["PascalCase", "UPPER_CASE"] },
        {
          selector: ["objectLiteralProperty", "typeProperty", "objectLiteralMethod"],
          format: null,
        },
      ],
    },
  },
  { files: TOOL_CONFIG_FILES, rules: { "no-restricted-syntax": ["error", NO_STAR_EXPORT] } },
  {
    // Stays below the line above: the later list wins, and a file of core called "a.config.ts" obeys core.
    //
    // The compiler already refuses the names of the browser and of Node, because core has no types for them. These
    // rules still hold when an outside package brings such types in. `Date`, `Intl` and `Math` belong to the language.
    files: ["packages/core/**"],
    rules: {
      "no-restricted-globals": [
        "error",
        { name: "Date", message: NO_CLOCK },
        // Through globalThis every other name could be reached unseen.
        ...["globalThis", ...Object.keys({ ...globals.browser, ...globals.node })].map((name) => ({
          name,
          message: CORE_ONLY_CALCULATES,
        })),
      ],
      "@typescript-eslint/no-restricted-types": [
        "error",
        { types: { Date: { message: NO_CLOCK } } },
      ],
      "no-restricted-imports": [
        "error",
        {
          // Newer versions of Node also list "node:test" and the like, which the pattern below refuses already.
          paths: builtinModules
            .filter((name) => !name.startsWith("node:"))
            .map((name) => ({ name, message: CORE_ONLY_CALCULATES })),
          patterns: [{ regex: "^node:", message: CORE_ONLY_CALCULATES }],
        },
      ],
      // This list and the next replace the ones above, so they repeat them.
      "no-restricted-properties": [
        "error",
        ...NO_HTML_SINKS,
        {
          object: "Math",
          property: "random",
          message:
            "Core draws no random number: let it arrive as an argument, so that a test can repeat the case.",
        },
        // Without an argument it formats the present moment, and unless told otherwise in the time zone of the device.
        { object: "Intl", property: "DateTimeFormat", message: NO_CLOCK },
      ],
      "no-restricted-syntax": [
        "error",
        NO_STAR_EXPORT,
        NO_DEFAULT_EXPORT,
        NO_DECLARED_NAME,
        NO_LATER_IMPORT,
      ],
    },
  },
  { files: TEST_FILES, rules: { "max-lines-per-function": "off", "max-lines": "off" } },
  {
    files: SCRIPT_FILES,
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: { globals: globals.node },
    rules: {
      "@typescript-eslint/explicit-module-boundary-types": "off",
      "@typescript-eslint/naming-convention": "off",
      "no-console": "off",
    },
  },
);
