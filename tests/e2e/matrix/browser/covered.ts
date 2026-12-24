// The check "covered": no text, no control and no page of a book lies under something else at the place where it is drawn.
import { readColour } from "./colour.ts";
import { controlsOf, type Drawn, isDrawn, linesOf, nameOf, pagesOf, pointsIn } from "./drawn.ts";
import { bringIntoView, keepScroll } from "./holders.ts";
import { withStyle } from "./with-style.ts";

/**
 * Finds each text, control and page of a book with something over it, and each control whose taps something else would catch.
 */
export function findCovered(screen: Element): Promise<readonly string[]> {
  const controls = controlsOf(screen);
  const lines = linesOf(screen);
  return keepScroll(screen, async () => {
    const caught = new Map(controls.map((control) => [control, describeCaught(control)]));
    const covered = await withEverythingInReach(() =>
      [...lines, ...controls, ...pagesOf(screen)].flatMap((drawn) => {
        const found = describeCovered(drawn);
        // What covers a control mostly catches its taps too: one sentence about it is enough.
        return found.length > 0 ? found : (caught.get(drawn) ?? []);
      }),
    );
    return [...covered, ...lines.flatMap(describeSqueezed)];
  });
}

/** `elementsFromPoint` leaves out what no pointer can hit, but the eye sees it. */
async function withEverythingInReach<Found>(work: () => Found): Promise<Found> {
  const inert = document.querySelectorAll("[inert]");
  for (const element of inert) element.toggleAttribute("inert", false);
  try {
    return await withStyle("*, ::before, ::after { pointer-events: auto !important }", work);
  } finally {
    for (const element of inert) element.toggleAttribute("inert", true);
  }
}

/** Two lines of one text stand in the same element, so `findCover` cannot see that one lies on the other. */
function describeSqueezed(line: Drawn, index: number, lines: readonly Drawn[]): readonly string[] {
  const next = lines[index + 1];
  if (next?.element !== line.element) return [];
  const [upper, lower] = [line.box(), next.box()];
  const isBelow = lower.top > upper.top + 1 && lower.left < upper.right && lower.right > upper.left;
  // The box of a line keeps room above and below the letters, so in a tight title two boxes overlap a little.
  if (!isBelow || upper.bottom - lower.top < upper.height * 0.3) return [];
  return [`The lines of ${line.name} lie on each other. Write line-height without a unit.`];
}

/** A press in the middle has to reach the control, also when what lies over it cannot be seen. */
function describeCaught(control: Drawn): readonly string[] {
  const { element, name, box } = control;
  bringIntoView(control);
  // A link that wraps has a box for each line, and the middle of all of them together can lie beside it.
  const { left, top, width, height } = element.getClientRects()[0] ?? box();
  const hit = document.elementFromPoint(left + width / 2, top + height / 2);
  // Not in the window at all: that is for the check "cut" to say.
  if (hit === null) return [];
  // A label passes the press on to its field.
  const reached = hit.closest("label")?.control ?? hit;
  if (element.contains(reached)) return [];
  return [
    `A press on ${name} reaches ${nameOf(hit)} instead. ` +
      `Move one of them, or give the upper one pointer-events: none.`,
  ];
}

function describeCovered(drawn: Drawn): readonly string[] {
  bringIntoView(drawn);
  const cover = pointsIn(drawn.box())
    .map((point) => findCover(drawn, point))
    .find((found) => found !== undefined);
  if (cover === undefined) return [];
  return [
    `${drawn.name} lies under ${cover}. ` +
      `Move one of them, or let the screen end with as much free room as a fixed bar needs.`,
  ];
}

/** Goes from the top element at a point down to the drawn thing and returns the name of the first one that paints. */
function findCover({ element, kind }: Drawn, point: DOMPoint): string | undefined {
  const stack = document.elementsFromPoint(point.x, point.y);
  const own = stack.indexOf(element);
  // Not there at all: it is cut off at this point, which is for the check "cut" to say.
  const above = stack.slice(0, Math.max(own, 0));
  const cover = above.find((one) => {
    // What a control holds is its own label, and what a page holds is the book. For a text, whatever lies over it is foreign.
    if (kind !== "line" && element.contains(one)) return false;
    // The dots of a book lie in the corner of its cover, which stays a button all around them. Over a text they would be foreign.
    if (kind === "control" && one.closest("[data-in-corner]") !== null) return false;
    // Something that comes twice stands below with its box and above with its ::before or ::after alone.
    return stack.lastIndexOf(one) > own ? paintsAround(one) : paintsAt(one, point);
  });
  return cover && nameOf(cover);
}

function paintsAt(element: Element, point: DOMPoint): boolean {
  if (!isDrawn(element)) return false;
  return (
    element.matches("img, video, canvas, iframe, svg *") ||
    hasGround(getComputedStyle(element)) ||
    paintsAround(element) ||
    hasLetterAt(element, point)
  );
}

function paintsAround(element: Element): boolean {
  return ["::before", "::after"].some((part) => {
    const style = getComputedStyle(element, part);
    const isThere = !["none", "normal"].includes(style.content) && style.display !== "none";
    return isThere && style.visibility === "visible" && style.opacity !== "0" && hasGround(style);
  });
}

/** Says whether a style paints a ground, be it one colour, a gradient or a picture. */
export function hasGround({ backgroundImage, backgroundColor }: CSSStyleDeclaration): boolean {
  return backgroundImage !== "none" || readColour(backgroundColor).alpha > 0;
}

function hasLetterAt(element: Element, { x, y }: DOMPoint): boolean {
  return linesOf(element)
    .filter((line) => line.element === element)
    .some(({ box }) => {
      const { left, right, top, bottom } = box();
      return x > left && x < right && y > top && y < bottom;
    });
}
