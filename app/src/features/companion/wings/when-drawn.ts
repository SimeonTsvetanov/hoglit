// Whether every drawing of a scene is there. A browser shows each as it comes, so without this the sleeves and the hat would leap through
// the air while the body is still on its way.
import { startMovement } from "../../../shell/motion/index.ts";

/** No longer than this a scene waits for its drawings, unless it says so: then the reader goes on without it. */
const PATIENCE_MS = 1500;

/** Held here, so that the browser does not forget what it has read. */
const held = new Map<string, HTMLImageElement>();
/** The files that can be drawn at once. */
const there = new Set<string>();

/** The pictures of the scene. The cover of a book is not among them: it is no file of ours, and comes with the book. */
const picturesOf = (scene: Element): readonly string[] =>
  Array.from(
    scene.querySelectorAll("image, img"),
    (picture) => picture.getAttribute("href") ?? picture.getAttribute("src") ?? "",
  ).filter((address) => address !== "" && !address.startsWith("blob:"));

/** What the scene takes out of sheets that hold several drawings, by the file. */
function sheetsOf(scene: Element): ReadonlyMap<string, readonly SVGUseElement[]> {
  const sheets = new Map<string, readonly SVGUseElement[]>();
  for (const use of scene.querySelectorAll("use")) {
    const [file = ""] = (use.getAttribute("href") ?? "").split("#");
    if (file !== "") sheets.set(file, [...(sheets.get(file) ?? []), use]);
  }
  return sheets;
}

/** Fetches pictures that a scene will need, each once. */
export function fetchPictures(addresses: readonly string[]): void {
  for (const address of addresses) {
    if (held.has(address)) continue;
    const picture = new Image();
    held.set(address, picture);
    picture.src = address;
    picture.decode().then(
      () => there.add(address),
      () => held.delete(address), // the next scene asks for it again
    );
  }
}

/** A sheet says nothing when it has come. What is taken out of it has a size from then on. */
const hasSize = (use: SVGUseElement): boolean => {
  const { width, height } = use.getBBox();
  return width > 0 || height > 0;
};

/** Tells whether all of it can be drawn in the next frame. The scene has to be in the page. */
export function isDrawn(scene: Element): boolean {
  for (const [file, uses] of sheetsOf(scene)) {
    if (!there.has(file) && uses.some(hasSize)) there.add(file);
    if (!there.has(file)) return false;
  }
  return picturesOf(scene).every((address) => there.has(address));
}

/**
 * Calls back once: at once when all of it is there, else as soon as it is, or with `false` when it takes too long. Keep the scene
 * out of sight until then, with `visibility` and not with `display`.
 *
 * @param signal - Ends the waiting.
 * @param patience - How long it may take, in milliseconds.
 */
export function whenDrawn(
  scene: Element,
  signal: AbortSignal,
  act: (isDrawn: boolean) => void,
  patience = PATIENCE_MS,
): void {
  fetchPictures(picturesOf(scene));
  if (isDrawn(scene)) {
    act(true);
    return;
  }
  const stop = startMovement((waited) => {
    const isThere = isDrawn(scene);
    if (!isThere && waited < patience) return "moving";
    act(isThere);
    return "still";
  });
  signal.addEventListener("abort", stop);
}
