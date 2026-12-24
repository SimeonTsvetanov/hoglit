// Calculates with colours: how well one can be read on another, and which readable one is nearest.

/** Red, green and blue, each from 0 to 255. */
export type Rgb = readonly [red: number, green: number, blue: number];

/** WCAG 2.2 AA, for letters of every size. */
export const LEAST_CONTRAST = 4.5;

/** A colour as a reader changes it. */
export interface Tone {
  /** From 0 to 360, round the circle of colours: 0 is red, 120 green, 240 blue. */
  readonly hue: number;
  /** From 0, a grey, to 100. */
  readonly strength: number;
  /** From 0, black, to 100, white. */
  readonly lightness: number;
}

/** Returns the contrast of two colours as WCAG 2.2 calculates it, from 1 to 21. */
export function contrastOf(one: Rgb, other: Rgb): number {
  const [light, dark] = [brightnessOf(one), brightnessOf(other)].toSorted((a, b) => b - a);
  return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05);
}

function brightnessOf([red, green, blue]: Rgb): number {
  const linear = (part: number): number => {
    const share = part / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue);
}

/** Reads `#rrggbb`. */
export function readHex(hex: string): Rgb {
  const number = Number.parseInt(hex.slice(1), 16);
  return [(number >> 16) & 255, (number >> 8) & 255, number & 255];
}

/** Writes `#rrggbb`. */
export const writeHex = (colour: Rgb): string =>
  `#${colour.map((part) => part.toString(16).padStart(2, "0")).join("")}`;

/** Returns the tone of a colour. A grey has no hue and gets 0. */
export function toneOf(colour: Rgb): Tone {
  const [red, green, blue] = colour.map((part) => part / 255) as [number, number, number]; // because `map` forgets the length
  const most = Math.max(red, green, blue);
  const least = Math.min(red, green, blue);
  const range = most - least;
  const lightness = (most + least) / 2;
  if (range === 0) return { hue: 0, strength: 0, lightness: Math.round(lightness * 100) };
  let sixth = (red - green) / range + 4;
  if (most === red) sixth = (green - blue) / range + 6;
  else if (most === green) sixth = (blue - red) / range + 2;
  return {
    hue: Math.round((sixth % 6) * 60),
    strength: Math.round((range / (1 - Math.abs(2 * lightness - 1))) * 100),
    lightness: Math.round(lightness * 100),
  };
}

/** Returns the colour of a tone. */
export function colourOf({ hue, strength, lightness }: Tone): Rgb {
  const light = lightness / 100;
  const reach = (strength / 100) * Math.min(light, 1 - light);
  const part = (offset: number): number => {
    const place = (offset + hue / 30) % 12;
    return Math.round((light - reach * Math.max(-1, Math.min(place - 3, 9 - place, 1))) * 255);
  };
  return [part(0), part(8), part(4)];
}

/**
 * Returns the tone nearest to one that can be read on another colour: only its lightness changes. Black or white can be read on
 * every colour, so there always is one.
 */
export function makeReadable(tone: Tone, on: Rgb): Tone {
  for (let step = 0; step <= 100; step += 1) {
    for (const lightness of [tone.lightness - step, tone.lightness + step]) {
      if (lightness < 0 || lightness > 100) continue;
      const near = { ...tone, lightness };
      if (contrastOf(colourOf(near), on) >= LEAST_CONTRAST) return near;
    }
  }
  return tone;
}
