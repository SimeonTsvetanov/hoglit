// Reads what an SVG draws, shape by shape, as the browser understands it. Both functions run inside a page of the browser, so nothing here
// may be used from outside of each.

/** One colour of a gradient, from 0 in its middle to 1 at its edge. */
export interface Stop {
  readonly at: number;
  readonly colour: string;
  readonly opacity: number;
}

/** A gradient round a point. */
export interface Gradient {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly stops: readonly Stop[];
  /** Whether its numbers are those of the sheet. Otherwise they are parts of the box round the shape. */
  readonly isOfSheet: boolean;
}

/** One shape. */
export interface Shape {
  /** Its outline, as an SVG path. A round shape is a circle of radius 1. */
  readonly path: string;
  /** Moves, turns (in degrees) and scales the outline, in this order from outside in. */
  readonly place: {
    readonly x: number;
    readonly y: number;
    readonly turned: number;
    readonly wide: number;
    readonly high: number;
  };
  /** The box round the outline. */
  readonly box: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  };
  readonly opacity: number;
  /** A colour, `url(#…)` for a gradient, or "none". */
  readonly fill: string;
  readonly stroke: string;
  readonly strokeWidth: number;
}

/** Lists the gradients on the page by their ids. */
export function readGradients(): Readonly<Record<string, Gradient>> {
  const read = (length: SVGAnimatedLength): number => {
    const { unitType, valueInSpecifiedUnits } = length.baseVal;
    const isPercentage = unitType === SVGLength.SVG_LENGTHTYPE_PERCENTAGE;
    return isPercentage ? valueInSpecifiedUnits / 100 : valueInSpecifiedUnits;
  };
  return Object.fromEntries(
    Array.from(document.querySelectorAll("radialGradient"), (gradient) => [
      gradient.id,
      {
        x: read(gradient.cx),
        y: read(gradient.cy),
        radius: read(gradient.r),
        stops: Array.from(gradient.querySelectorAll("stop"), (stop) => ({
          at: stop.offset.baseVal,
          colour: getComputedStyle(stop).stopColor,
          opacity: Number(getComputedStyle(stop).stopOpacity),
        })),
        isOfSheet: gradient.getAttribute("gradientUnits") === "userSpaceOnUse",
      },
    ]),
  );
}

/** Lists the shapes of the only drawing on the page, from the back to the front. What is written in it (`paint-order`) is left out. */
export function readShapes(): readonly Shape[] {
  const CIRCLE = "M-1 0A1 1 0 1 1 1 0A1 1 0 1 1 -1 0Z";
  const drawing = document.querySelector("svg");
  if (drawing === null) throw new Error("The page has no drawing.");
  // The browser answers with an older kind of matrix, which knows one size for both directions.
  const readMatrix = (shape: SVGGraphicsElement): DOMMatrix =>
    DOMMatrix.fromMatrix(shape.getCTM() ?? undefined);
  const toSheet = readMatrix(drawing).inverse();
  const readShape = (shape: SVGGraphicsElement): Shape => {
    const { x, y, width, height } = shape.getBBox();
    const own = toSheet.multiply(readMatrix(shape));
    const isRound = shape.tagName !== "path";
    const place = isRound
      ? own.translate(x + width / 2, y + height / 2).scale(width / 2, height / 2)
      : own;
    const { opacity, strokeWidth } = getComputedStyle(shape);
    const find = (name: string): string | null | undefined =>
      shape.closest(`[${name}]`)?.getAttribute(name);
    return {
      path: isRound ? CIRCLE : (shape.getAttribute("d") ?? ""),
      place: {
        x: place.e,
        y: place.f,
        turned: (Math.atan2(own.b, own.a) * 180) / Math.PI,
        wide: Math.hypot(place.a, place.b),
        high: Math.hypot(place.c, place.d),
      },
      box: isRound ? { x: -1, y: -1, width: 2, height: 2 } : { x, y, width, height },
      opacity: Number(opacity),
      fill: find("fill") ?? "#000000",
      stroke: find("stroke") ?? "none",
      strokeWidth: Number.parseFloat(strokeWidth),
    };
  };
  const shapes = drawing.querySelectorAll<SVGGraphicsElement>("path, ellipse, circle");
  return Array.from(shapes)
    .filter((shape) => shape.closest("defs, [paint-order]") === null)
    .map(readShape);
}
