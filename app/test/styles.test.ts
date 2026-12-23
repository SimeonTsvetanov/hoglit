// The first tests read the style files of the app; the others show on made-up ones that a problem would be found.
import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { LOOKS } from "../src/shell/look/index.ts";
import { findStyleProblems } from "./styles.ts";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const read = (path: string): string => readFileSync(join(ROOT, path), "utf8");

/** The privacy page in the evening has colours of its own until the app has an evening look. */
const EVENING = "privacy-page-evening.css";

describe("the styles of the app", () => {
  it("leave every colour to the looks, which all set the same names", () => {
    const paths = globSync("{app/{src,build},design}/**/*.css", { cwd: ROOT }).filter(
      (path) => !path.endsWith(EVENING),
    );
    const files = new Map(paths.map((path) => [path.replaceAll("\\", "/"), read(path)]));
    expect([...files.keys()]).toContain("design/tokens.css");
    expect(findStyleProblems({ looks: LOOKS, files })).toEqual([]);
  });

  it("leave the privacy page in the evening no name that the look does not have", () => {
    const namesIn = (path: string): readonly string[] => read(path).match(/--[\w-]+(?=:)/g) ?? [];
    const names = namesIn(`app/build/${EVENING}`);
    expect(names).toContain("--look-ink");
    expect(namesIn("app/src/shell/look/looks/glass.css")).toEqual(
      expect.arrayContaining([...names]),
    );
  });

  it("give the phone the colour of the look that the page begins with", () => {
    const page = read("app/index.html");
    const [, look = ""] = /data-look="(\w+)"/.exec(page) ?? [];
    const [, colour = ""] =
      /--look-bar: (#\w{6});/.exec(read(`app/src/shell/look/looks/${look}.css`)) ?? [];
    expect(page).toContain(`<meta name="theme-color" content="${colour}" />`);
    expect(JSON.parse(read("app/public/manifest.webmanifest"))).toMatchObject({
      background_color: colour,
      theme_color: colour,
    });
  });
});

describe("findStyleProblems", () => {
  const DAY = "app/src/shell/look/looks/day.css";
  const NIGHT = "app/src/shell/look/looks/night.css";
  const IMPORTS = "app/src/shell/look/look.css";
  const SHELF = "app/src/features/library/ui/shelf-screen.css";

  const lookFile = (look: string, values: string): string => `[data-look="${look}"] { ${values} }`;
  const FILES = {
    [IMPORTS]: '@import "./looks/day.css"; @import "./looks/night.css";',
    [DAY]: lookFile("day", "--look-ink: #3a1428; --look-panel: white"),
    [NIGHT]: lookFile("night", "--look-ink: #f6f2ff; --look-panel: black"),
  };
  /** Checks two sound looks after putting these files among theirs, or in their place. */
  const problemsWith = (
    files: Readonly<Record<string, string>>,
    looks: readonly string[] = ["day", "night"],
  ): readonly string[] =>
    findStyleProblems({ looks, files: new Map(Object.entries({ ...FILES, ...files })) });

  it("is content with looks that set the same names, and with styles that use them", () => {
    const shelf = `
      /* The red of the drawing, #f00, is not here. */
      @media (hover: hover) { .library-red:hover { color: var(--look-ink); } }
      .library-empty { font-family: "Red Hat"; background: transparent; border-color: ButtonText }`;
    expect(problemsWith({ [SHELF]: shelf })).toEqual([]);
  });

  it("names the value that a look lacks", () => {
    expect(problemsWith({ [NIGHT]: lookFile("night", "--look-ink: #f6f2ff;") })).toEqual([
      `${NIGHT} does not set --look-panel, which another look sets: add it.`,
    ]);
  });

  it("names a time that would still move for a reader who asks for less motion", () => {
    const day = lookFile("day", "--look-time-wave: 900ms; --look-time-short: 260ms");
    const night = lookFile("night", "--look-time-wave: 0ms; --look-time-short: 0ms");
    const imports = `${FILES[IMPORTS]} [data-look] { --look-time-short: 0ms; }`;
    expect(problemsWith({ [DAY]: day, [NIGHT]: night, [IMPORTS]: imports })).toEqual([
      `${IMPORTS} does not set --look-time-wave to 0ms for less motion: add it to the last block.`,
    ]);
  });

  it.each([
    "color: #3a1428",
    "color: #FFF",
    "background: rgba(0, 0, 0, 0.5)",
    "border: 1px solid White",
    "box-shadow: 0 1px 2px oklch(50% 0.1 20)",
    "background: linear-gradient(red, var(--look-ink))",
  ])("finds the colour in %s", (line) => {
    expect(problemsWith({ [SHELF]: `.library-empty { ${line}; margin: 0 }` })).toEqual([
      `${SHELF} has a colour of its own, "${line}": use a value of the look, var(--look-…).`,
    ]);
  });

  it("finds a name that nobody sets", () => {
    expect(problemsWith({ [SHELF]: "p { color: var(--look-inc) }" })).toEqual([
      `${SHELF} asks for --look-inc, which no style file sets: correct the name.`,
    ]);
  });

  it("finds a look without a file, a file without a look, and a look that does not reach the page", () => {
    expect(problemsWith({}, ["day", "paper"])).toEqual([
      `${NIGHT} belongs to no look: add its name to LOOKS (looks.ts), or remove it.`,
      "app/src/shell/look/looks/paper.css is missing: copy the file of another look.",
    ]);
    expect(problemsWith({ [IMPORTS]: '@import "./looks/day.css";' })).toEqual([
      `${IMPORTS} has to begin with @import "./looks/night.css"; too.`,
    ]);
    expect(problemsWith({ [NIGHT]: FILES[NIGHT].replace("night", "nihgt") })).toEqual([
      `${NIGHT} has to set its values in [data-look="night"] { … }.`,
    ]);
  });
});
