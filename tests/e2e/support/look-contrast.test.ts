// Every ink of every look where it may stand, by calculation: 4.5:1 for all of them, also the large ones, for which WCAG
// and so the check "contrast" of the screen matrix are content with 3:1 (docs/SPEC.md, AC-13). The matrix measures what
// is really drawn.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FIELD_COUNT } from "../../../app/src/features/library/drawn-cover.ts";
import { type Look, LOOKS, PAGE_COLOURS } from "../../../app/src/shell/look/index.ts";
import { brightnessOf, type Colour, contrastOf, mix } from "../matrix/browser/colour.ts";
import { readLookValue } from "./look-values.ts";

const NEEDED = 4.5;

/** A colour and how much of it covers what is behind, 0 to 1. */
interface Paint {
  readonly colour: Colour;
  readonly alpha: number;
}

/** Reads all colours in a value of a look, in the two notations that the looks use. */
function paintsIn(look: Look, name: string): readonly [Paint, ...Paint[]] {
  const value = readLookValue(look, name);
  const [first, ...rest] = [...value.matchAll(/#([\da-f]{6})\b|rgba\(([^)]+)\)/g)].map(
    ([, hex, parts]) => {
      const numbers =
        hex?.match(/../g)?.map((two) => parseInt(two, 16)) ?? parts?.split(",").map(Number);
      const [red = 0, green = 0, blue = 0, alpha = 1] = numbers ?? [];
      return { colour: [red, green, blue] as const, alpha };
    },
  );
  if (first === undefined) {
    throw new Error(`${look}.css has no colour in ${name}. Correct the name here.`);
  }
  return [first, ...rest];
}

/** What can lie behind a text: each solid colour of a value, bare and under each of the see-through ones. */
function groundsIn(look: Look, name: string): readonly Colour[] {
  const paints = paintsIn(look, name);
  const solid = paints.filter(({ alpha }) => alpha === 1).map(({ colour }) => colour);
  const lights = paints.filter(({ alpha }) => alpha < 1);
  return solid.flatMap((under) => [
    under,
    ...lights.map(({ colour, alpha }) => mix(colour, under, alpha)),
  ]);
}

/** The lowest contrast of a text on any of these grounds. */
function lowestContrast(look: Look, text: string, grounds: readonly Colour[]): number {
  const [ink] = paintsIn(look, text);
  return Math.min(
    ...grounds.map((ground) => contrastOf(brightnessOf(ink.colour), brightnessOf(ground))),
  );
}

/** The same grounds, seen through each colour of a value. */
const underPaint = (look: Look, name: string, grounds: readonly Colour[]): readonly Colour[] =>
  paintsIn(look, name).flatMap(({ colour, alpha }) =>
    grounds.map((ground) => mix(colour, ground, alpha)),
  );

const underButton = (look: Look, grounds: readonly Colour[]): readonly Colour[] =>
  underPaint(look, "--look-alt", grounds);

/** The colours of the drawn covers. */
const FIELDS = Array.from({ length: FIELD_COUNT }, (_, index) => index + 1);
const COVER_STYLES = readFileSync(
  new URL("../../../app/src/features/library/ui/book-cover.css", import.meta.url),
  "utf8",
);

/** Returns what a class of the drawn covers sets. */
function coverRule(name: string): string {
  const [, rule] = new RegExp(`\\.${name} \\{([^}]*)\\}`).exec(COVER_STYLES) ?? [];
  if (rule === undefined) {
    throw new Error(`book-cover.css has no class ${name}. Add it, or correct FIELD_COUNT.`);
  }
  return rule;
}

/** Returns the name of the ink on one of the colours: its own, or else the one that every drawn cover has. */
function inkOnField(field: number): string {
  const rules = coverRule(`library-drawn--${String(field)}`) + coverRule("library-drawn");
  const [, ink] = /--cover-ink: var\(([\w-]+)\)/.exec(rules) ?? [];
  if (ink === undefined) {
    throw new Error("book-cover.css sets no --cover-ink. Correct the name in the test.");
  }
  return ink;
}

describe.each(LOOKS)("every text of %s can be read", (look) => {
  it.each(["--look-ink", "--look-soft"])("%s on the ground", (text) => {
    expect(lowestContrast(look, text, groundsIn(look, "--look-ground"))).toBeGreaterThanOrEqual(
      NEEDED,
    );
  });

  it("the ink on a button, on the ground", () => {
    const grounds = underButton(look, groundsIn(look, "--look-ground"));
    expect(lowestContrast(look, "--look-ink", grounds)).toBeGreaterThanOrEqual(NEEDED);
  });

  it.each(["--look-ink", "--look-soft"])("%s on a panel", (text) => {
    expect(lowestContrast(look, text, groundsIn(look, "--look-panel"))).toBeGreaterThanOrEqual(
      NEEDED,
    );
  });

  it("the ink on a button, on a panel", () => {
    const grounds = underPaint(look, "--look-alt-on-panel", groundsIn(look, "--look-panel"));
    expect(lowestContrast(look, "--look-ink", grounds)).toBeGreaterThanOrEqual(NEEDED);
  });

  it.each(["--look-on-water", "--look-soft-on-water"])("%s on the bare water", (text) => {
    expect(lowestContrast(look, text, groundsIn(look, "--look-water"))).toBeGreaterThanOrEqual(
      NEEDED,
    );
  });

  it("the ink on a button, on the water", () => {
    const grounds = underButton(look, groundsIn(look, "--look-water"));
    expect(lowestContrast(look, "--look-on-water", grounds)).toBeGreaterThanOrEqual(NEEDED);
  });

  const PAPERS = ["--look-paper", ...PAGE_COLOURS.map((colour) => `--look-page-${colour}`)];
  it.each(PAPERS)("the inks on %s, the page of a book", (paper) => {
    const inks =
      paper === "--look-paper"
        ? ["--look-on-paper", "--look-soft-on-paper", "--look-link-on-paper"]
        : [`${paper}-ink`, `${paper}-soft`, `${paper}-link`];
    for (const ink of inks) {
      expect(lowestContrast(look, ink, groundsIn(look, paper)), ink).toBeGreaterThanOrEqual(NEEDED);
    }
  });

  it("the words of danger, on their button and on a row of a sheet", () => {
    const row = underPaint(look, "--look-alt-on-panel", groundsIn(look, "--look-panel"));
    const button = groundsIn(look, "--look-danger");
    expect(lowestContrast(look, "--look-on-danger", button)).toBeGreaterThanOrEqual(NEEDED);
    expect(lowestContrast(look, "--look-danger-on-panel", row)).toBeGreaterThanOrEqual(NEEDED);
  });

  it("the words on the main button", () => {
    expect(
      lowestContrast(look, "--look-on-main", groundsIn(look, "--look-main")),
    ).toBeGreaterThanOrEqual(NEEDED);
  });
});

describe.each(LOOKS)("the words on a cover that the app draws in %s can be read", (look) => {
  const HILLS = ["--look-cover-hill-far", "--look-cover-hill-near"];

  it.each(FIELDS)("on colour %i, on its sun and on its hills", (field) => {
    const bare = groundsIn(look, `--look-cover-${String(field)}`);
    // One after the other as they are drawn, so the darkest ground has the sun and both hills on it.
    const grounds = ["--look-cover-sun", ...HILLS].reduce(
      (so, picture) => [...so, ...underPaint(look, picture, so)],
      bare,
    );
    expect(lowestContrast(look, inkOnField(field), grounds)).toBeGreaterThanOrEqual(NEEDED);
  });
});

it("the water gives its own inks to everything that stands on it", () => {
  // Without these lines the numbers above say nothing about the screens: a text there would take an ink of the ground.
  const file = new URL("../../../app/src/shell/look/ui/water.css", import.meta.url);
  const water = readFileSync(file, "utf8");
  expect(water).toContain("--look-ink: var(--look-on-water);");
  expect(water).toContain("--look-soft: var(--look-soft-on-water);");
});
