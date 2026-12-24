// Brings the font of the dress into the frame. The pages are a document of their own, so they get its files as bytes: the frame
// may fetch nothing.
import type { PageFont } from "@app/core/contracts";

/** The fonts that a frame has, by name, each with what is left to wait for. */
const inFrames = new WeakMap<Document, Map<string, Promise<void> | undefined>>();

/**
 * Lets a font into a frame, once. It stays there, so going back to it later costs nothing.
 *
 * @returns Nothing when its letters can be measured now, else a promise for that moment. A file that the browser cannot read
 * is no failure: the text shows in the next font of the list.
 */
export function letFontIn(frame: Document, { name, files }: PageFont): Promise<void> | undefined {
  const { defaultView } = frame;
  const fonts = inFrames.get(frame) ?? new Map<string, Promise<void> | undefined>();
  inFrames.set(frame, fonts);
  if (defaultView === null || files.length === 0 || fonts.has(name)) return fonts.get(name);
  const faces = files.map(
    ({ bytes, style, weight }) => new defaultView.FontFace(name, bytes, { style, weight }),
  );
  for (const face of faces) frame.fonts.add(face);
  // Chromium has read the bytes by now; another browser may do it a moment later.
  if (faces.every(({ status }) => status === "loaded")) {
    fonts.set(name, undefined);
    return undefined;
  }
  const reading = Promise.allSettled(faces.map((face) => face.load())).then(() => {
    fonts.set(name, undefined);
  });
  fonts.set(name, reading);
  return reading;
}
