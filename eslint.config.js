// ESLint flat config: the promises of docs/PLAN.md §2 and §6 that a linter can keep. Formatting is Prettier's job.
// Rules between layers and between modules are the work of scripts/structure.
// The promises that a comment or a type package could switch off without a sound are tested in scripts/lint.test.ts.
import { builtinModules } from "node:module";
import js from "@eslint/js";
import reactX from "eslint-plugin-react-x";
import { defineConfig } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";
import { deletionBlocks, NO_LATER_DELETION } from "./scripts/lint/deletion-of-facts.js";

/** Files whose tool requires `export default`. */
const TOOL_CONFIG_FILES = ["**/*.config.{js,ts}", "tests/e2e/support/tell-at-once.ts"];
/** Tests read best as long `describe` blocks; the size limits apply to source only. */
const TEST_FILES = ["**/*.test.{ts,tsx}", "**/*.spec.ts", "tests/**"];
/**
 * Files that are wrong on purpose. The fixtures of the structure check import what does not exist or may not be imported,
 * and the hostile book brings a script. They belong to no TypeScript project, and lint, which needs one, cannot read them.
 */
const BROKEN_ON_PURPOSE = ["tests/structure/*.fixture.ts", "samples/shelf/**"];
/** Code of others, copied: we keep it as its author wrote it (packages/engines/src/vendor/foliate-js/README.md). */
const COPIED_LIBRARY_FILES = ["packages/engines/src/vendor/*/**/*.js"];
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
  selector: String.raw`ImportExpression:not([source.value=/^\.\/words\/[a-z]+\.json$/])`,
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

/** React's own way to turn a text into HTML: as an attribute, and as a property given to `createElement` or spread. */
const NO_HTML_ATTRIBUTE = {
  selector: ["JSXAttribute[name.name=NAME]", "Property[key.name=NAME]", "Property[key.value=NAME]"]
    .join()
    .replaceAll("NAME", '"dangerouslySetInnerHTML"'),
  message: HTML_SINK,
};

/**
 * Selects what the braces of a component give: the value itself, or one side of a condition, up to three deep. A selector
 * cannot say "however deep", and one more level would be a component that nobody can read.
 */
const inBraces = (value) =>
  [0, 1, 2, 3]
    .map((depth) => ":matches(ConditionalExpression, LogicalExpression) > ".repeat(depth))
    .map(
      (conditions) => `JSXExpressionContainer > ${conditions}:matches(${value}, TemplateLiteral)`,
    );

const LETTERS = String.raw`Literal[value=/\p{L}/u]`;
/** The attributes whose text a reader sees or hears. */
const SPOKEN_ATTRIBUTE =
  "JSXAttribute[name.name=/^(aria-(label|description|roledescription|valuetext|placeholder|braille\\w+)|title|alt|placeholder|label)$/]";
/** A text in a component would exist in one language only (docs/PLAN.md §3). */
const NO_TEXT_IN_COMPONENTS = [
  String.raw`JSXText[value=/\p{L}/u]`,
  `${SPOKEN_ATTRIBUTE} > ${LETTERS}`,
  ...inBraces(LETTERS).flatMap((text) => [
    `:matches(JSXElement, JSXFragment) > ${text}`,
    `${SPOKEN_ATTRIBUTE} > ${text}`,
  ]),
].map((selector) => ({
  selector,
  message: 'Every text is a key in the word files of its module: write it as say("key").',
}));
/** The attributes with which a drawing in a component takes a colour. */
const COLOUR_ATTRIBUTE =
  "JSXAttribute[name.name=/^(fill|stroke|color|(stop|flood|lighting)(-c|C)olor)$/]";
const COLOUR = "Literal[value=/^(?!(none|currentColor)$)/]";
/** The properties of a written style that take a colour. */
const PAINT =
  "Property[key.name=/^(background|backgroundImage|border|outline|fill|stroke|boxShadow|textShadow)$|color$/i]";
/** Another look would leave such a colour as it is (docs/PLAN.md §4). Style files: app/test/styles.test.ts. */
const NO_OWN_COLOUR = [
  `${COLOUR_ATTRIBUTE} > ${COLOUR}`,
  ...inBraces(COLOUR).map((colour) => `${COLOUR_ATTRIBUTE} > ${colour}`),
  `JSXAttribute[name.name="style"] ${PAINT}`,
].map((selector) => ({
  selector,
  message:
    "Only a look has colours: give the element a class and its style a value of the look, var(--look-…).",
}));
/** A style written into a component is out of reach for a look and for the limits of the window. */
const NO_STYLE_PROP = {
  selector: 'JSXAttribute[name.name="style"]',
  message: "Give the element a class and write its style into the style file beside the component.",
};
/**
 * The build moves such a `then` into its own loading, before it knows whether the styles have come. A missing style is then heard by
 * nobody, and a part that nobody needed shows the reader a failure.
 */
const NO_THEN_AT_IMPORT = {
  selector:
    "CallExpression[arguments.length=2][callee.property.name='then'][callee.object.type='ImportExpression']",
  message:
    "Here a missing style is not heard. Write `const load = () => import(…)` and then `load().then(…, …)`, or `try` with `await`.",
};
/** What holds in every file of the app: the shell, the features and what starts them. */
const APP_SYNTAX = [
  NO_STAR_EXPORT,
  NO_DEFAULT_EXPORT,
  NO_LATER_DELETION,
  NO_THEN_AT_IMPORT,
  NO_HTML_ATTRIBUTE,
  ...NO_TEXT_IN_COMPONENTS,
  ...NO_OWN_COLOUR,
];
/** One loop draws all movement. It obeys "less motion" and asks for no frame while nothing moves (docs/PLAN.md §9.4). */
const NO_OWN_FRAMES =
  "Call startMovement of shell.motion: it stops by itself and obeys less motion.";
const NO_OTHER_WINDOW =
  "page.screenshot() first gives the page another window, without the hinge: take takePicture(page) of tests/e2e/support/windows.ts.";
/** A skipped test turns nothing red, so nobody would ask again whether the browser has learned it. */
const NO_SILENT_SKIP =
  "Nothing is skipped here: name the test, its browsers and the reason in tests/e2e/support/exceptions.ts. It then has to fail.";

/** `defineModule` alone knows a slot only as a function, so a screen with wrong props would compile. */
const FEATURE_TYPE = {
  selector: 'CallExpression[callee.name="defineModule"] > :not(TSSatisfiesExpression).arguments',
  message: "Write defineModule({ … } satisfies Feature): only then are its screens checked.",
};

export default defineConfig(
  {
    ignores: [
      "**/dist/**",
      "**/.tsbuild/**",
      "coverage/**",
      ...BROKEN_ON_PURPOSE,
      ...COPIED_LIBRARY_FILES,
    ],
  },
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
  {
    files: ["app/src/**/*.{ts,tsx}"],
    extends: [reactX.configs["recommended-type-checked"]],
    rules: { "no-restricted-syntax": ["error", ...APP_SYNTAX, NO_STYLE_PROP] },
  },
  {
    // The two that put things where only a number can say: the pages of the window, and what moves.
    files: ["app/src/shell/{layers,motion}/**/*.tsx"],
    rules: { "no-restricted-syntax": ["error", ...APP_SYNTAX] },
  },
  {
    files: ["app/src/**/*.{ts,tsx}"],
    ignores: ["app/src/shell/motion/**"],
    rules: {
      "no-restricted-globals": ["error", { name: "requestAnimationFrame", message: NO_OWN_FRAMES }],
      "no-restricted-properties": [
        "error",
        ...NO_HTML_SINKS,
        { property: "requestAnimationFrame", message: NO_OWN_FRAMES },
      ],
    },
  },
  deletionBlocks({ ignores: [...TEST_FILES, "**/test/**"] }),
  {
    // The app has the same in its longer list, APP_SYNTAX.
    files: ["packages/{engines,platform}/src/**/*.ts"],
    rules: {
      "no-restricted-syntax": ["error", NO_STAR_EXPORT, NO_DEFAULT_EXPORT, NO_LATER_DELETION],
    },
  },
  {
    files: ["tests/e2e/**"],
    rules: {
      "no-restricted-properties": [
        "error",
        ...NO_HTML_SINKS,
        { property: "screenshot", message: NO_OTHER_WINDOW },
        ...["skip", "fixme"].map((property) => ({ property, message: NO_SILENT_SKIP })),
      ],
    },
  },
  {
    files: ["app/src/features/**/module.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        NO_STAR_EXPORT,
        NO_DEFAULT_EXPORT,
        NO_LATER_DELETION,
        FEATURE_TYPE,
      ],
    },
  },
  {
    // Made-up modules and screens for tests speak to no reader. Only those of the app: core has a longer list to keep.
    files: ["app/src/**/test/**"],
    rules: {
      "no-restricted-syntax": ["error", NO_STAR_EXPORT, NO_DEFAULT_EXPORT, NO_HTML_ATTRIBUTE],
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
