// ESLint flat config: the promises of docs/PLAN.md §6 that a linter can keep. Formatting is Prettier's job.
// Rules between layers arrive with T-04, rules between modules with T-05.
import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";

/** Files whose tool requires `export default`. */
const TOOL_CONFIG_FILES = ["**/*.config.{js,ts}"];
/** Tests read best as long `describe` blocks; the size limits apply to source only. */
const TEST_FILES = ["**/*.test.{ts,tsx}", "**/*.spec.ts", "tests/**"];
/** Plain JavaScript run by Node: root configs, the repository's scripts and the generators under docs/. */
const SCRIPT_FILES = ["*.{js,mjs}", "scripts/**/*.{js,mjs}", "docs/**/*.{js,mjs}"];

const HTML_SINK =
  "This turns text into HTML, so a book or a note could run code: use textContent or build elements.";

export default defineConfig(
  { ignores: ["**/dist/**", "**/.tsbuild/**", "coverage/**"] },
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
      "no-restricted-syntax": [
        "error",
        {
          selector: "ExportDefaultDeclaration",
          message:
            "Use a named export: a name can be searched and renamed, a default export cannot.",
        },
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
      "no-restricted-properties": [
        "error",
        ...["innerHTML", "outerHTML", "insertAdjacentHTML", "srcdoc"].map((property) => ({
          property,
          message: HTML_SINK,
        })),
        ...["write", "writeln"].map((property) => ({
          object: "document",
          property,
          message: HTML_SINK,
        })),
      ],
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
  { files: TOOL_CONFIG_FILES, rules: { "no-restricted-syntax": "off" } },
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
