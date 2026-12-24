// The window as the eye gets it: gradients, pictures and glass are all in the pixels, and in no style of an element.
import { brightnessOf, type Colour } from "./colour.ts";
import { withStyle } from "./with-style.ts";

/** A picture of the window, one pixel for each CSS pixel. */
export interface Picture {
  /** The colour at a place in the window, or `undefined` outside it. */
  readonly colourAt: (x: number, y: number) => Colour | undefined;
}

/** Reads every pixel of the window as it stands now. */
export async function readWindow(): Promise<Picture> {
  const { width, height, data } = await readPixels(await window.takePngOfWindow());
  const { clientWidth, clientHeight } = document.documentElement;
  // Otherwise every place would be read wrongly, without a word.
  if (width !== clientWidth || height !== clientHeight) {
    throw new Error(
      `The picture is ${String(width)}x${String(height)}, the window ${String(clientWidth)}x${String(clientHeight)}. ` +
        "Give the test its window with setWindow: it sets one pixel for each CSS pixel.",
    );
  }
  return {
    colourAt: (x, y) => {
      const [column, row] = [Math.floor(x), Math.floor(y)];
      if (column < 0 || row < 0 || column >= width || row >= height) return undefined;
      const [red = 0, green = 0, blue = 0] = data.subarray((row * width + column) * 4);
      return [red, green, blue];
    },
  };
}

async function readPixels(base64: string): Promise<ImageData> {
  const bytes = Uint8Array.from(atob(base64), (letter) => letter.charCodeAt(0));
  const image = await createImageBitmap(new Blob([bytes]));
  const paper = new OffscreenCanvas(image.width, image.height).getContext("2d");
  if (paper === null) throw new Error("This browser gives no canvas to read a picture with.");
  paper.drawImage(image, 0, 0);
  return paper.getImageData(0, 0, image.width, image.height);
}

/** Hides every letter and leaves the icons. Not by `color`: one drawn with `currentcolor` would vanish as well. */
const NO_LETTERS = `
  *, ::before, ::after, ::placeholder {
    -webkit-text-fill-color: transparent !important;
    text-decoration-color: transparent !important;
    text-shadow: none !important;
    transition: none !important;
  }
  svg text, svg text * { fill: transparent !important }
`;

/** Reads every pixel of what stands behind the letters. */
export function readWindowWithoutLetters(): Promise<Picture> {
  return withStyle(NO_LETTERS, readWindow);
}

/** A place in the window. */
export interface Pixel {
  readonly x: number;
  readonly y: number;
}

/** Gives the middles of all pixels in a box, one by one: a long page has millions, and mostly the first few are enough. */
export function* pixelsIn({ left, top, right, bottom }: DOMRect): Generator<Pixel, undefined> {
  for (let y = Math.floor(top); y < bottom; y += 1) {
    for (let x = Math.floor(left); x < right; x += 1) yield { x: x + 0.5, y: y + 0.5 };
  }
}

/** Returns how bright a place is, or `undefined` outside the picture. */
export function brightnessAt({ colourAt }: Picture, { x, y }: Pixel): number | undefined {
  const colour = colourAt(x, y);
  return colour && brightnessOf(colour);
}
