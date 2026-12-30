// The small magnifying glasses on the pictures of the pages. They stand in our page over the frame and not in it: so no word of the
// book moves for them, and a finger on them is heard in every browser. They lie in the box that moves with the page.
import type { PageDress, PictureGlass, Publication } from "@app/core/contracts";

/** The colours of a glass: those of the letters and the paper, which can be told apart on every page. */
type GlassColours = Pick<PageDress, "textColour" | "paperColour">;

/** The glasses of the piece that is shown. */
export interface PictureGlasses {
  /** Lays one on each picture that is there and large enough, and takes the others away. To be called after every layout. */
  readonly lay: () => void;
  /** Opens the picture on which a tap has landed, as its glass does. Returns whether it has a glass, and so was opened. */
  readonly openAt: OpenPictureAt;
  readonly release: () => void;
}

/**
 * Asks for the picture under a tap.
 *
 * @param across - Where the tap was, from 0 at the left edge of the window to 1 at the right.
 */
export type OpenPictureAt = (target: Element, across: number) => boolean;

/** What they need. */
export interface GlassParts {
  readonly glass: PictureGlass;
  /** Returns the elements whose picture is there. */
  readonly drawn: () => readonly Element[];
  readonly loadPicture: Publication["loadPicture"];
  readonly colours: () => GlassColours;
  /** Whether an element stands on the page that is shown. The keyboard and a screen reader find no glass on any other. */
  readonly isSeen: (element: Element) => boolean;
  /** On a picture that leaves no room for a tap beside it: whether one there may open it. Elsewhere it turns the page. */
  readonly isMiddle: ((across: number) => boolean) | undefined;
}

/** Finds them among the elements over the pages. */
export const GLASS = "[data-glass]";

/** The square that a finger hits, and the glass in it, in CSS pixels. */
const TARGET = 44;
const ROUND = 30;

/** A smaller picture is a sign or an ornament, and the glass would cover it. In CSS pixels, as it stands on the page. */
const LEAST = { width: 96, height: 72 } as const;

/** Of the height of the page. A picture that takes more, such as a cover, would leave nobody a place to turn the page. */
const FILLS_PAGE = 0.7;

/** Creates them. None is there before the first `lay`. */
export function createPictureGlasses(parts: GlassParts): PictureGlasses {
  const { drawn, colours, isSeen } = parts;
  const buttons = new Map<Element, HTMLButtonElement>();
  const lay = (): void => {
    // First all that is read, and only then what is written, or the browser would lay the page out for each of them.
    const places = drawn().map((element) => ({
      ...{ element, place: placeOf(element), isOnPage: isSeen(element) },
    }));
    for (const { element, place, isOnPage } of places) {
      if (place === undefined) {
        buttons.get(element)?.remove();
        buttons.delete(element);
        continue;
      }
      const button = buttons.get(element) ?? createGlass(parts, element);
      buttons.set(element, button);
      paint(button, colours());
      (element as HTMLElement | SVGElement).style.cursor = "zoom-in"; // a press on the picture itself opens it too
      button.style.left = `${String(place.right - TARGET)}px`;
      button.style.top = `${String(place.top)}px`;
      button.tabIndex = isOnPage ? 0 : -1;
      button.ariaHidden = isOnPage ? null : "true";
      if (!button.isConnected) place.around.append(button);
    }
  };
  return {
    lay,
    openAt: (target, across) => {
      const element = target.closest("[data-picture]");
      const button = element === null ? undefined : buttons.get(element);
      if (element === null || button === undefined) return false;
      if (parts.isMiddle?.(across) === false && fillsPage(element)) return false;
      button.click();
      return true;
    },
    release: () => {
      for (const button of buttons.values()) button.remove();
      buttons.clear();
    },
  };
}

function fillsPage(element: Element): boolean {
  const page = element.ownerDocument.defaultView?.innerHeight ?? Infinity;
  return element.getBoundingClientRect().height > page * FILLS_PAGE;
}

/** The upper right corner of a picture, counted from what holds its frame, which moves with the page. */
interface Place {
  readonly around: Element | ShadowRoot;
  readonly right: number;
  readonly top: number;
}

/** Returns where a glass belongs, or nothing when the picture has no use for one: too small, or not to be seen. */
function placeOf(element: Element): Place | undefined {
  const { right, top, width, height } = element.getBoundingClientRect();
  if (width < LEAST.width || height < LEAST.height) return undefined;
  const frame = element.ownerDocument.defaultView?.frameElement;
  const around = frame?.parentNode as Element | ShadowRoot | null | undefined; // because a frame stands in nothing else
  if (!frame || !around) return undefined;
  const inner = frame.getBoundingClientRect();
  const outer = ("host" in around ? around.host : around).getBoundingClientRect();
  return { around, right: inner.left - outer.left + right, top: inner.top - outer.top + top };
}

function createGlass({ glass, loadPicture }: GlassParts, element: Element): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset["glass"] = "";
  const description = element.getAttribute("alt")?.trim() ?? "";
  button.ariaLabel = description === "" ? glass.label() : `${glass.label()}: ${description}`;
  Object.assign(button.style, {
    ...{ position: "absolute", zIndex: "1", padding: "0", border: "0", background: "none" },
    ...{ display: "grid", placeItems: "center", cursor: "zoom-in" },
    ...{ width: `${String(TARGET)}px`, height: `${String(TARGET)}px` },
  });
  button.style.setProperty("-webkit-tap-highlight-color", "transparent");
  button.append(drawGlass());
  button.addEventListener("click", (event) => {
    event.stopPropagation(); // because the page takes a tap for a turn
    // A key goes on to turn the pages after a finger or a mouse, and does not press the glass once more.
    if (event.detail > 0) button.blur();
    void openPicture(element.getAttribute("data-picture") ?? "");
  });
  const openPicture = async (name: string): Promise<void> => {
    const picture = await loadPicture(name);
    if (picture.ok && button.isConnected) glass.onOpen({ picture: picture.value, description });
  };
  return button;
}

const SVG = "http://www.w3.org/2000/svg";

/** Draws a magnifying glass with a plus in it, on a round ground. */
function drawGlass(): SVGElement {
  const drawing = document.createElementNS(SVG, "svg");
  for (const [name, value] of Object.entries({
    ...{ viewBox: "0 0 30 30", width: ROUND, height: ROUND, "aria-hidden": "true" },
    ...{ fill: "none", "stroke-width": 2.2, "stroke-linecap": "round" },
  })) {
    drawing.setAttribute(name, String(value));
  }
  const ground = document.createElementNS(SVG, "circle");
  for (const [name, value] of Object.entries({ cx: 15, cy: 15, r: 15, stroke: "none" })) {
    ground.setAttribute(name, String(value));
  }
  const lines = document.createElementNS(SVG, "path");
  lines.setAttribute(
    "d",
    "M19.5 13.5a6 6 0 1 1-12 0a6 6 0 0 1 12 0zM18 18l4.5 4.5M13.5 11v5M11 13.5h5",
  );
  drawing.append(ground, lines);
  return drawing;
}

/** Gives a glass the colours of the page. A little of the picture shines through its ground. */
function paint(button: HTMLButtonElement, { textColour, paperColour }: GlassColours): void {
  const drawing = button.firstElementChild as SVGElement; // because drawGlass made it
  drawing.style.stroke = paperColour;
  drawing.style.fill = textColour;
  (drawing.lastElementChild as SVGElement).style.fill = "none";
  drawing.style.opacity = "0.85";
}
