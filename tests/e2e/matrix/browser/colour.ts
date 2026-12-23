// Colours as numbers, and how far apart two of them are for the eye (WCAG 2.2, "contrast ratio").

/** Red, green and blue, 0 to 255 each. */
export type Colour = readonly [red: number, green: number, blue: number];

/** Reads a colour of CSS in any notation, by painting with it. `alpha`: 0 lets everything through, 1 nothing. */
export function readColour(css: string): { readonly colour: Colour; readonly alpha: number } {
  const paper = new OffscreenCanvas(1, 1).getContext("2d");
  if (paper === null) throw new Error("This browser gives no canvas to read a colour with.");
  paper.fillStyle = css;
  paper.fillRect(0, 0, 1, 1);
  const [red = 0, green = 0, blue = 0, alpha = 0] = paper.getImageData(0, 0, 1, 1).data;
  return { colour: [red, green, blue], alpha: alpha / 255 };
}

/** Lays a colour over another one that shows through. */
export function mix(over: Colour, under: Colour, alpha: number): Colour {
  const lay = (part: 0 | 1 | 2): number => over[part] * alpha + under[part] * (1 - alpha);
  return [lay(0), lay(1), lay(2)];
}

/** How bright the eye finds a colour, 0 to 1. The numbers are those of the WCAG definition of relative luminance. */
export function brightnessOf([red, green, blue]: Colour): number {
  const linear = (value: number): number => {
    const part = value / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue);
}

/** The contrast of two brightnesses: 1 when they are equal, 21 for black on white. */
export function contrastOf(one: number, other: number): number {
  return (Math.max(one, other) + 0.05) / (Math.min(one, other) + 0.05);
}
