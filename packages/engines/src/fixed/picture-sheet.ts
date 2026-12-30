// A picture as one sheet that is drawn once and then only moved. A browser that is left to draw an `img` in another size does so
// piece by piece, each time the hands rest, and on a phone the room behind the picture shines through where a piece is late.
import type { Size } from "./zoom.ts";

/** The sheet, which the hands move with `transform`. */
export interface PictureSheet {
  readonly element: HTMLElement;
  /** Makes it as large as the picture is when all of it is seen. */
  readonly fit: (size: Size) => void;
  /** Says how many times as large it is seen, so that the right one of its two drawings is on top. */
  readonly seenAt: (scale: number) => void;
}

/** The most that one drawing may have: 48 MB of memory, and less than Safari allows. */
const MOST_PIXELS = 12_000_000;
/** A drawing of lines is sharp in any size. It is drawn so many times as large as it is seen at first. */
const LINES_ARE_DRAWN = 3;
/** From here on the fine drawing is on top. Below it the graphics chip would leave lines out, because it does not mix all pixels. */
const FINE_FROM = 1.2;

/**
 * Draws a picture that has been read.
 *
 * @param isLines - Whether it is a drawing of lines (SVG), which has no pixels of its own.
 */
export function createPictureSheet(
  image: HTMLImageElement,
  { isLines, description, paperColour }: SheetLook,
): PictureSheet {
  const element = document.createElement("div");
  Object.assign(element.style, {
    ...{ position: "absolute", inset: "0", margin: "auto", willChange: "transform" },
    ...{ background: paperColour, webkitTouchCallout: "none" },
  });
  if (description !== "") {
    element.role = "img";
    element.ariaLabel = description;
  }
  const [whole, fine] = isLines
    ? [createLines(image), createLines(image)]
    : [createDots(image), createDots(image)];
  element.append(whole.element, fine.element);
  return {
    element,
    fit: (size) => {
      element.style.width = `${String(size.width)}px`;
      element.style.height = `${String(size.height)}px`;
      whole.draw(size, devicePixelRatio);
      const own = image.naturalWidth / size.width;
      fine.draw(size, isLines ? devicePixelRatio * LINES_ARE_DRAWN : own);
    },
    seenAt: (scale) => {
      // Not `visibility`: what cannot be seen at all may lose its drawing, and it would come back a moment too late.
      fine.element.style.opacity = scale < FINE_FROM ? "0.001" : "1";
    },
  };
}

/** What a sheet looks like besides its picture. */
interface SheetLook {
  readonly isLines: boolean;
  /** What a screen reader says of it. */
  readonly description: string;
  readonly paperColour: string;
}

/** One drawing of the picture, with a density of its own. */
interface Drawing {
  readonly element: HTMLElement;
  /** Draws it for a size in CSS pixels, with so many pixels for each of them. */
  readonly draw: (size: Size, density: number) => void;
}

/** Draws the dots of a photograph into a canvas, which the graphics chip keeps in one piece. */
function createDots(image: HTMLImageElement): Drawing {
  const element = document.createElement("canvas");
  const paint = (): void => {
    const pen = element.getContext("2d");
    if (pen === null) return;
    pen.imageSmoothingQuality = "high";
    pen.clearRect(0, 0, element.width, element.height);
    pen.drawImage(image, 0, 0, element.width, element.height);
  };
  element.addEventListener("contextrestored", paint); // after the phone has taken its memory back
  return {
    element,
    draw: (size, density) => {
      const pixels = layOut(element, size, density);
      element.width = pixels.width;
      element.height = pixels.height;
      paint();
    },
  };
}

/** Lets the browser draw the lines of an SVG: not every one can put a drawing without a size into a canvas. */
function createLines(image: HTMLImageElement): Drawing {
  const element = new Image();
  element.src = image.src;
  element.alt = "";
  element.draggable = false;
  element.style.maxWidth = "none";
  return {
    element,
    draw: (size, density) => {
      layOut(element, size, density);
    },
  };
}

/**
 * Makes an element as large as its pixels and then smaller by a scale: so it stays sharp also where the browser keeps it in pieces.
 *
 * @returns How many pixels it has.
 */
function layOut({ style }: HTMLElement, { width, height }: Size, density: number): Size {
  const by = Math.min(density, Math.sqrt(MOST_PIXELS / (width * height)));
  const pixels = {
    width: Math.max(1, Math.round(width * by)),
    height: Math.max(1, Math.round(height * by)),
  };
  const [across, down] = [pixels.width / devicePixelRatio, pixels.height / devicePixelRatio];
  Object.assign(style, {
    ...{ position: "absolute", left: "0", top: "0", transformOrigin: "0 0" },
    ...{ width: `${String(across)}px`, height: `${String(down)}px`, willChange: "transform" },
    transform: `scale(${String(width / across)}, ${String(height / down)})`,
  });
  return pixels;
}
