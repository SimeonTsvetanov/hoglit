// Writes the moving picture that Android shows until the app has drawn its page: the rolled-up hedgehog, which rocks as it does on the
// page (app/src/shell/motion/start-scene.css). Android wants it as one of its own drawings, so the shapes of the SVG are written anew.
// https://developer.android.com/develop/ui/views/launch/splash-screen
import type { Gradient, Shape } from "./browser/read-shapes.ts";

/** Where it lies. */
export const START_FILE = "android/app/src/main/res/drawable-v31/start_ball.xml";

/** The sheet of the drawing: the middle of the ball, and its width. app/src/features/companion/opening/ball.ts knows them too. */
const BALL = { x: 240, y: 364, width: 284 } as const;

/** Android takes a sheet of 288 parts and shows a circle of 192 in its middle. */
const SHEET = 288;
/** The ball is as wide as on the page of a phone. StartPlugin.kt knows how much of the circle that is. */
const BALL_WIDTH = 170;

/** How it rocks: the numbers of start-scene.css. Every part goes from one side to the other. */
const ROCKS = { ms: 550, turned: 13, aside: 0.09 * (304 / BALL.width) * BALL_WIDTH } as const;

const round = (value: number): string => String(Number(value.toFixed(3)));

/** Writes a colour as Android wants it: how much it covers first. */
function writeColour(colour: string, opacity: number): string {
  const numbers = colour.startsWith("#")
    ? readHex(colour)
    : (colour.match(/[\d.]+/g) ?? []).map(Number);
  const [red, green, blue] = numbers;
  if (red === undefined || green === undefined || blue === undefined) {
    throw new Error(`${colour} is no colour that is known here.`);
  }
  return `#${[opacity * 255, red, green, blue]
    .map((part) => Math.round(part).toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase()}`;
}

const readHex = (colour: string): readonly number[] =>
  [1, 3, 5].map((at) => Number.parseInt(colour.slice(at, at + 2), 16));

/** The gradients of a drawing by their ids. */
type Gradients = Readonly<Record<string, Gradient>>;

/** Returns the attribute for a colour, or the element for a gradient. */
function writePaint(
  name: "fillColor" | "strokeColor",
  { paint, box }: { readonly paint: string; readonly box: Shape["box"] },
  gradients: Gradients,
): readonly [string, string] {
  if (paint === "none") return ["", ""];
  const id = /^url\(#([\w-]+)\)$/.exec(paint)?.[1];
  if (id === undefined) return [` android:${name}="${writeColour(paint, 1)}"`, ""];
  const gradient = gradients[id];
  if (gradient === undefined) throw new Error(`There is no round gradient "${id}".`);
  const { x, y, radius } = gradient.isOfSheet ? gradient : fitInto(box, gradient);
  const items = gradient.stops.map(
    ({ at, colour, opacity }) =>
      `<item android:color="${writeColour(colour, opacity)}" android:offset="${round(at)}" />`,
  );
  const at = `android:centerX="${round(x)}" android:centerY="${round(y)}"`;
  return [
    "",
    `<aapt:attr name="android:${name}"><gradient android:type="radial" ${at} android:gradientRadius="${round(radius)}">${items.join("")}</gradient></aapt:attr>`,
  ];
}

/** Turns parts of a box into places on it. Android knows only round gradients, so in a long box it gets the size between. */
const fitInto = (
  box: Shape["box"],
  { x, y, radius }: Gradient,
): Pick<Gradient, "x" | "y" | "radius"> => ({
  x: box.x + x * box.width,
  y: box.y + y * box.height,
  radius: (radius * (box.width + box.height)) / 2,
});

function writeShape(shape: Shape, gradients: Gradients): string {
  const { path, place, box, opacity, strokeWidth } = shape;
  const [fillColour, fillGradient] = writePaint("fillColor", { paint: shape.fill, box }, gradients);
  const [strokeColour, strokeGradient] = writePaint(
    "strokeColor",
    { paint: shape.stroke, box },
    gradients,
  );
  const line =
    shape.stroke === "none"
      ? ""
      : ` android:strokeWidth="${round(strokeWidth)}" android:strokeLineCap="round" android:strokeLineJoin="round"`;
  const seen = opacity === 1 ? "" : ` android:fillAlpha="${round(opacity)}"`;
  const outline = `<path android:pathData="${path}"${fillColour}${strokeColour}${line}${seen}`;
  const inside = fillGradient + strokeGradient;
  const drawn = inside === "" ? `${outline} />` : `${outline}>${inside}</path>`;
  const { x, y, turned, wide, high } = place;
  const isInPlace = [x, y, turned, wide - 1, high - 1].every((value) => Math.abs(value) < 0.001);
  if (isInPlace) return drawn;
  const moved = `android:translateX="${round(x)}" android:translateY="${round(y)}"`;
  const sized = `android:scaleX="${round(wide)}" android:scaleY="${round(high)}"`;
  return `<group ${moved} android:rotation="${round(turned)}" ${sized}>${drawn}</group>`;
}

const writeMovement = (name: string, far: number): string =>
  `<objectAnimator android:propertyName="${name}" android:duration="${String(ROCKS.ms)}" ` +
  `android:valueFrom="${round(-far)}" android:valueTo="${round(far)}" android:valueType="floatType" ` +
  'android:repeatCount="infinite" android:repeatMode="reverse" ' +
  'android:interpolator="@android:interpolator/accelerate_decelerate" />';

/** Writes the file. */
export function writeStart(shapes: readonly Shape[], gradients: Gradients): string {
  const size = round(BALL_WIDTH / BALL.width);
  const middle = String(SHEET / 2);
  const sheet = `android:width="${String(SHEET)}dp" android:height="${String(SHEET)}dp" android:viewportWidth="${String(SHEET)}" android:viewportHeight="${String(SHEET)}"`;
  return `<?xml version="1.0" encoding="utf-8"?>
<!-- What Android shows until the page of the app is drawn: app/src/features/companion/pictures/hedgehog-curled.svg, rocking.
     \`pnpm icons:write\` writes this file. -->
<animated-vector xmlns:android="http://schemas.android.com/apk/res/android" xmlns:aapt="http://schemas.android.com/aapt" xmlns:tools="http://schemas.android.com/tools" tools:ignore="VectorPath,VectorRaster">
<aapt:attr name="android:drawable">
<vector ${sheet}>
<group android:translateX="${middle}" android:translateY="${middle}">
<group android:name="ball">
<group android:scaleX="${size}" android:scaleY="${size}">
<group android:translateX="${String(-BALL.x)}" android:translateY="${String(-BALL.y)}">
${shapes.map((shape) => writeShape(shape, gradients)).join("\n")}
</group>
</group>
</group>
</group>
</vector>
</aapt:attr>
<target android:name="ball">
<aapt:attr name="android:animation">
<set>
${writeMovement("rotation", ROCKS.turned)}
${writeMovement("translateX", ROCKS.aside)}
</set>
</aapt:attr>
</target>
</animated-vector>
`;
}
