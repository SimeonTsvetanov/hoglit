// What keeps the looks replaceable (docs/PLAN.md §4, "a look"): each is one block of values, all set the same names, and
// no other style file has a colour. A new look then reaches every screen, and none of them has to know it.
// Texts in, problems out; styles.test.ts reads the style files of the repository.

/** Where the value file of each look lies. */
const LOOK_FOLDER = "app/src/shell/look/looks/";
/** The style file that brings the looks into the page. */
const LOOK_IMPORTS = "app/src/shell/look/look.css";

/** A colour written as a number or as a function that makes one. */
const COLOUR_CODE =
  /#[\da-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix|light-dark)\(/i;
/**
 * The colours that CSS knows by name. `transparent` and `currentColor` are missing on purpose: they fit every look. So are
 * the colours of the system, such as `ButtonText`: they are the reader's own.
 */
const COLOUR_NAMES: ReadonlySet<string> = new Set(
  (
    "aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood " +
    "cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray " +
    "darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen " +
    "darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue " +
    "firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew " +
    "hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan " +
    "lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray " +
    "lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue " +
    "mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred " +
    "midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid " +
    "palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple " +
    "rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue " +
    "slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow " +
    "yellowgreen"
  ).split(" "),
);

/** What {@link findStyleProblems} compares. */
interface StyleCheck {
  /** The looks that the app knows by name. */
  readonly looks: readonly string[];
  /** Every style file of the app: its path from the root of the repository, written with `/`, and its text. */
  readonly files: ReadonlyMap<string, string>;
}

/** Returns a sentence for each problem: the file, what is wrong in it and what to do. */
export function findStyleProblems({ looks, files }: StyleCheck): readonly string[] {
  const sheets = new Map([...files].map(([path, text]) => [path, readDeclarations(text)] as const));
  return [
    ...findLookFileProblems(looks, files),
    ...findNameProblems(sheets),
    ...findRestlessTimes(sheets),
    ...findColours(sheets),
    ...findUnknownNames(sheets),
  ];
}

/** One line of a style: `color: var(--look-ink)`. */
interface Declaration {
  readonly name: string;
  readonly value: string;
}

/** Reads all declarations of a style file. What stands in quotes is left out: a name of a font can hold a colour. */
function readDeclarations(text: string): readonly Declaration[] {
  const bare = text.replace(/\/\*.*?\*\//gs, "").replace(/"[^"]*"|'[^']*'/g, '""');
  // A selector such as `a:hover` ends with a brace, a declaration with a semicolon or with the end of its block.
  return [...bare.matchAll(/([\w-]+)\s*:\s*([^;{}]+)(?=[;}])/g)].map(
    ([, name = "", value = ""]) => ({ name, value: value.trim() }),
  );
}

const isLook = (path: string): boolean => path.startsWith(LOOK_FOLDER);

/** Every look has its file, every file its look, and the file reaches the page and sets its values under that name. */
function findLookFileProblems(
  looks: readonly string[],
  files: ReadonlyMap<string, string>,
): readonly string[] {
  const pathOf = (look: string): string => `${LOOK_FOLDER}${look}.css`;
  const strays = [...files.keys()]
    .filter((path) => isLook(path) && !looks.some((look) => pathOf(look) === path))
    .map((path) => `${path} belongs to no look: add its name to LOOKS (looks.ts), or remove it.`);
  const imports = files.get(LOOK_IMPORTS) ?? "";
  const broken = looks.flatMap((look) => {
    const text = files.get(pathOf(look));
    if (text === undefined) return [`${pathOf(look)} is missing: copy the file of another look.`];
    return [
      ...(text.includes(`[data-look="${look}"] {`)
        ? []
        : [`${pathOf(look)} has to set its values in [data-look="${look}"] { … }.`]),
      ...(imports.includes(`@import "./looks/${look}.css";`)
        ? []
        : [`${LOOK_IMPORTS} has to begin with @import "./looks/${look}.css"; too.`]),
    ];
  });
  return [...strays, ...broken];
}

type Sheets = ReadonlyMap<string, readonly Declaration[]>;

/** All looks set the same names: a value that one lacks would silently stay that of nobody. */
function findNameProblems(sheets: Sheets): readonly string[] {
  const namesByLook = [...sheets]
    .filter(([path]) => isLook(path))
    .map(([path, declarations]) => ({ path, names: declarations.map(({ name }) => name) }));
  const all = new Set(namesByLook.flatMap(({ names }) => names));
  return namesByLook.flatMap(({ path, names }) =>
    [...all]
      .filter((name) => !names.includes(name))
      .map((name) => `${path} does not set ${name}, which another look sets: add it.`),
  );
}

/** What every time of a look is called. */
const TIME = "--look-time-";

/** A reader who asks for less motion gets none: whatever time a look sets, look.css sets it to 0 for them. */
function findRestlessTimes(sheets: Sheets): readonly string[] {
  const stilled = (sheets.get(LOOK_IMPORTS) ?? [])
    .filter(({ value }) => value === "0ms")
    .map(({ name }) => name);
  const times = [...sheets]
    .filter(([path]) => isLook(path))
    .flatMap(([, declarations]) => declarations.map(({ name }) => name))
    .filter((name) => name.startsWith(TIME) && !stilled.includes(name));
  return [...new Set(times)].map(
    (name) =>
      `${LOOK_IMPORTS} does not set ${name} to 0ms for less motion: add it to the last block.`,
  );
}

/** Only a look has colours. */
function findColours(sheets: Sheets): readonly string[] {
  const hasColour = (value: string): boolean =>
    COLOUR_CODE.test(value) ||
    value
      .toLowerCase()
      .split(/[^\w-]+/)
      .some((word) => COLOUR_NAMES.has(word));
  return [...sheets]
    .filter(([path]) => !isLook(path))
    .flatMap(([path, declarations]) =>
      declarations
        .filter(({ value }) => hasColour(value))
        .map(
          ({ name, value }) =>
            `${path} has a colour of its own, "${name}: ${value}": use a value of the look, var(--look-…).`,
        ),
    );
}

/** A misspelt name is no error for a browser: the line just has no effect. */
function findUnknownNames(sheets: Sheets): readonly string[] {
  const known = new Set([...sheets.values()].flat().map(({ name }) => name));
  return [...sheets].flatMap(([path, declarations]) =>
    declarations
      .flatMap(({ value }) => [...value.matchAll(/var\(\s*(--[\w-]+)/g)])
      .flatMap(([, name = ""]) => (known.has(name) ? [] : [name]))
      .map((name) => `${path} asks for ${name}, which no style file sets: correct the name.`),
  );
}
