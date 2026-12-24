// What a style of a book may say. A style cannot run a script, but it can make the browser fetch something.

/**
 * The functions that a value may use: they calculate, or name a colour, a form or a number. Every one that takes an address
 * is missing, `url()`, `src()`, `image()`, `image-set()` and `cross-fade()`, and so are those that bring in a text from
 * elsewhere, in which an address could hide: `var()`, `env()`, `attr()`.
 */
const ALLOWED_FUNCTIONS: ReadonlySet<string> = new Set(
  `calc clamp max min
   color color-mix hsl hsla hwb lab lch light-dark oklab oklch rgb rgba
   conic-gradient linear-gradient radial-gradient repeating-linear-gradient repeating-radial-gradient
   counter counters
   circle ellipse inset polygon
   matrix rotate rotatex rotatey scale scalex scaley skew skewx skewy translate translatex translatey
   cubic-bezier fit-content minmax repeat steps`.split(/\s+/),
);

/**
 * Leads to another part of the same page, such as a colour that runs through a drawing: `url(#sky)`. The name may hold any
 * letter, but none of the signs that end it, or the end could be hidden.
 */
const ADDRESS_INSIDE = /url\(\s*(["']?)#[^\s"'()\\]+\1\s*\)/gi;

/** A function with its name. Brackets inside a calculation have none. */
const FUNCTION = /([\w-]*)\(/g;

/**
 * Tells whether a value of a style, or a block of them, asks for nothing outside the page.
 *
 * It is strict: a value that it cannot read is refused. A backslash can hide any letter (`u\72l` is `url`), and an empty
 * value is how a browser says that it does not know yet what will stand there.
 */
export function hasNoAddress(value: string): boolean {
  const rest = value.replace(ADDRESS_INSIDE, "");
  if (value === "" || rest.includes("\\")) return false;
  return [...rest.matchAll(FUNCTION)].every(
    ([, name = ""]) => name === "" || ALLOWED_FUNCTIONS.has(name.toLowerCase()),
  );
}
