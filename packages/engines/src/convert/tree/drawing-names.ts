// The names of drawings (SVG) and formulas (MathML). HTML does not tell large letters from small ones and our chapters hold small
// ones; XML does, and there an e-ink reader finds no "viewbox".

/** Elements of a drawing with a large letter in their name. */
const ELEMENTS = [
  "clipPath",
  "foreignObject",
  "linearGradient",
  "radialGradient",
  "textPath",
] as const;

/** Its attributes with one. */
const ATTRIBUTES = ["preserveAspectRatio", "viewBox"] as const;

const byName = (names: readonly string[]): ReadonlyMap<string, string> =>
  new Map(names.map((name) => [name.toLowerCase(), name]));

const ELEMENT_NAMES = byName(ELEMENTS);
const ATTRIBUTE_NAMES = byName(ATTRIBUTES);

/** Returns the name of an element of a drawing as XML wants it. */
export const drawingElement = (name: string): string => ELEMENT_NAMES.get(name) ?? name;

/** Returns the name of an attribute of a drawing as XML wants it. */
export const drawingAttribute = (name: string): string => ATTRIBUTE_NAMES.get(name) ?? name;

/** The space of names that each of the two kinds needs in XML. */
export const NAMESPACES: ReadonlyMap<string, string> = new Map([
  ["svg", "http://www.w3.org/2000/svg"],
  ["math", "http://www.w3.org/1998/Math/MathML"],
]);
