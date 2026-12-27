// What a chapter may bring: elements and attributes. Everything that is not named here is taken out. Nothing on these lists
// runs a script or makes the browser fetch something; keep it so when you add a name. The one exception: an attribute of a
// drawing can hold an address, so `isAllowedAttribute` looks at its value too.
import { namesIn } from "../names-in.ts";
import { hasNoAddress } from "./allowed-styles.ts";
import { isNestedTooDeep } from "./nesting-depth.ts";

/** The elements and attributes of one language of markup. */
interface AllowedNames {
  readonly elements: ReadonlySet<string>;
  readonly attributes: ReadonlySet<string>;
}

/**
 * Allowed on every element. `name` is missing on purpose: `<img name="body">` would stand in the place of `document.body`,
 * and our own code would take the picture for the chapter.
 */
const EVERYWHERE = namesIn(`
  aria-describedby aria-hidden aria-label aria-labelledby aria-level class dir hidden id lang role title
`);

const HTML = "http://www.w3.org/1999/xhtml";
const SVG = "http://www.w3.org/2000/svg";

/** By the address of its namespace, because the same name can mean something else in another language. */
const ALLOWED: ReadonlyMap<string | null, AllowedNames> = new Map([
  [
    HTML,
    {
      elements: namesIn(`
        a abbr address article aside b bdi bdo big blockquote body br caption center cite code col colgroup data dd del
        details dfn div dl dt em figcaption figure font footer h1 h2 h3 h4 h5 h6 header hgroup hr i img ins kbd li main
        mark menu nav ol p pre q rb rp rt rtc ruby s samp section small span strike strong sub summary sup table tbody td
        tfoot th thead time tr tt u ul var wbr
      `),
      attributes: namesIn(`
        align alt border cellpadding cellspacing clear color colspan datetime face headers height open reversed rowspan
        scope size span start type valign value width
      `),
    },
  ],
  [
    SVG,
    {
      // Without `use` and the animations: the one shows what an address leads to, the others can change an attribute later.
      elements: namesIn(`
        circle clipPath defs desc ellipse foreignObject g image line linearGradient marker mask path pattern polygon
        polyline radialGradient rect stop svg text title tspan
      `),
      attributes: namesIn(`
        clip-path clip-rule clipPathUnits cx cy d dominant-baseline dx dy fill fill-opacity fill-rule font-family font-size
        font-style font-weight fx fy gradientTransform gradientUnits height letter-spacing marker-end marker-mid
        marker-start markerHeight markerUnits markerWidth mask offset opacity orient patternTransform patternUnits points
        preserveAspectRatio r refX refY rotate rx ry spreadMethod stop-color stop-opacity stroke stroke-dasharray
        stroke-dashoffset stroke-linecap stroke-linejoin stroke-miterlimit stroke-opacity stroke-width text-anchor
        textLength transform viewBox width word-spacing x x1 x2 y y1 y2
      `),
    },
  ],
  [
    "http://www.w3.org/1998/Math/MathML",
    {
      // `annotation` holds the formula once more, as text that no browser shows. It counts as text, so it stays.
      elements: namesIn(`
        annotation math menclose merror mfenced mfrac mi mmultiscripts mn mo mover mpadded mphantom mprescripts mroot mrow
        ms mspace msqrt mstyle msub msubsup msup mtable mtd mtext mtr munder munderover none semantics
      `),
      attributes: namesIn(`
        accent accentunder close columnalign columnspan depth display displaystyle encoding fence form height largeop
        linethickness lspace mathvariant maxsize minsize movablelimits notation open rowalign rowspan rspace scriptlevel
        separator separators stretchy symmetric voffset width
      `),
    },
  ],
]);

/** What goes with everything in it, because that is no text for a reader. Of any other element the content stays. */
const DROPPED = namesIn(
  "annotation-xml iframe metadata noembed noframes script style template title",
);

/** Two attributes of a table whose length has to be short, as in `border="1"`. The reason stands in page-limits.ts. */
const SHORT = namesIn("border cellspacing");
const SHORT_LENGTH = /^\d{0,2}(?:px)?$/;

/** The two elements that can show a picture of the book: `img`, and `image` in a drawing. */
const SHOWS_PICTURE = namesIn("img image");
/** The form that `ChapterDocument` promises for the name of a picture, and for that of a link. */
const GIVEN_NAME = /^[\w-]+$/;

/**
 * Decides about an element: it stays, or it goes and leaves its content, or it goes with its content.
 *
 * @remarks
 * A field of a form can take the place of these two names: `<input name="localName">`. The form then counts as unknown, which
 * is what it is. So keep `form` off both lists.
 */
export function judgeElement({
  namespaceURI,
  localName,
}: Pick<Element, "namespaceURI" | "localName">): "keep" | "unwrap" | "drop" {
  if (ALLOWED.get(namespaceURI)?.elements.has(localName) === true) return "keep";
  return DROPPED.has(localName) ? "drop" : "unwrap";
}

/** Tells whether an attribute may stay on an element that stays. */
export function isAllowedAttribute(
  { namespaceURI, localName }: Pick<Element, "namespaceURI" | "localName">,
  { name, value }: Pick<Attr, "name" | "value">,
): boolean {
  if (name === "data-picture") return SHOWS_PICTURE.has(localName) && GIVEN_NAME.test(value);
  // No address: only the name under which the publication finds the place.
  if (name === "data-link") {
    return namespaceURI === HTML && localName === "a" && GIVEN_NAME.test(value);
  }
  if (EVERYWHERE.has(name)) return true;
  if (SHORT.has(name) && !SHORT_LENGTH.test(value)) return false;
  if (ALLOWED.get(namespaceURI)?.attributes.has(name) !== true) return false;
  // In a drawing these attributes are styles. A colour or a shape can be an address, fill="url(https://…)", and it can stop
  // the browser with its depth.
  return namespaceURI !== SVG || (hasNoAddress(value) && !isNestedTooDeep(value));
}
