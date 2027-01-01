// The colours, corners, spaces and letter sizes of the website come from the look of the app or stand in one file,
// site/styles/values.css, so that nobody has to look for them in the others.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { COPIED_FILES, STYLE_SOURCES } from "./site-files.ts";

const read = (path: string): string =>
  readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const isOurs = (path: string): boolean => path.startsWith("site/");
/** The one file of the website that may have values of its own. */
const VALUES = "site/styles/values.css";
const own = STYLE_SOURCES.filter((path) => isOurs(path) && path !== VALUES)
  .map(read)
  .join("\n");
const look = STYLE_SOURCES.filter((path) => !isOurs(path) || path === VALUES)
  .map(read)
  .join("\n");
const names = (style: string, pattern: RegExp): readonly string[] => [
  ...new Set([...style.matchAll(pattern)].map((match) => match[1] ?? "")),
];

/** Returns the declarations of a style whose property matches, without comments. */
function declarationsOf(style: string, property: string): readonly (readonly [string, string])[] {
  const pattern = new RegExp(`(?<=[{;\\s])(${property})\\s*:\\s*([^;{}]+)`, "g");
  return [...style.replaceAll(/\/\*.*?\*\//gs, "").matchAll(pattern)].map(
    ([, name, value]) => [name ?? "", value ?? ""] as const,
  );
}

/** Returns the declarations with a colour of their own: whatever is neither a value of the look nor a word below. */
function findOwnColours(style: string): readonly string[] {
  const property =
    "(?:[\\w-]*color|background[\\w-]*|border[\\w-]*|outline|[\\w-]*shadow|text-decoration|fill|stroke|filter)";
  const notColours =
    /\b(?:none|inherit|currentcolor|solid|center|top|repeat-x|no-repeat|inset|collapse|underline|linear-gradient)\b/g;
  return declarationsOf(style, property)
    .filter(([, value]) =>
      /[a-z#]/i.test(
        value
          .replaceAll(/\b(?:var|url)\([^)]*\)/g, "")
          .replaceAll(/[\d.]+(?:px|r?em|%)/g, "")
          .replaceAll(notColours, ""),
      ),
    )
    .map((declaration) => declaration.join(": "));
}

/** Returns the declarations of a corner, a space or a letter size with a length of their own. `em` follows the letters. */
function findOwnSizes(style: string): readonly string[] {
  const property =
    "(?:font|font-size|padding[\\w-]*|margin[\\w-]*|(?:row-|column-)?gap|border[\\w-]*radius)";
  return declarationsOf(style, property)
    .filter(([, value]) => /\d(?!em\b)[a-z%]/i.test(value.replaceAll(/var\([^)]*\)/g, "")))
    .map((declaration) => declaration.join(": "));
}

describe("the styles of the website", () => {
  it("name no colour of their own", () => {
    expect(findOwnColours(own)).toEqual([]);
  });

  it("have no corner, space or letter size of their own", () => {
    expect(findOwnSizes(own)).toEqual([]);
  });

  it.each([
    "outline: 3px solid tomato",
    "box-shadow: 0 0 4px red",
    "background: linear-gradient(white, var(--look-ground))",
    "color: #fff",
    "color: oklch(60% 0.1 20)",
  ])("would be caught with the colour in %s", (declaration) => {
    expect(findOwnColours(`a { margin: 0; ${declaration}; }`)).toEqual([declaration]);
  });

  it.each(["font-size: 13px", "padding: 0 1rem", "border-radius: 50%", "gap: calc(2px + 1em)"])(
    "would be caught with the size in %s",
    (declaration) => {
      expect(findOwnSizes(`a { color: inherit; ${declaration}; }`)).toEqual([declaration]);
    },
  );

  it("use only values that exist", () => {
    const known = names(`${look}${own}`, /(--[\w-]+)\s*:/g);
    expect(names(own, /var\((--[\w-]+)/g).filter((name) => !known.includes(name))).toEqual([]);
  });

  it("never win by force", () => {
    expect(own).not.toContain("!important");
  });
});

it.each(Object.values(COPIED_FILES))("%s exists", (path) => {
  expect(existsSync(new URL(`../../${path}`, import.meta.url))).toBe(true);
});
