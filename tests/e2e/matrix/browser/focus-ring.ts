// The check "focusRing": who uses keys sees where he is (WCAG 2.2 AA, 2.4.7 and 1.4.11).
import { contrastOf } from "./colour.ts";
import { hasGround } from "./covered.ts";
import { CONTROLS, isDrawn, isField, nameOf } from "./drawn.ts";
import { keepScroll } from "./holders.ts";
import { brightnessAt, type Picture, type Pixel, pixelsIn, readWindow } from "./picture.ts";
import { isStop, type Stop, walkWithTab } from "./tab-walk.ts";
import { settle } from "./waiting.ts";

/** How far outside its control a ring is looked for, in CSS pixels. */
const REACH = 8;
const NEEDED_CONTRAST = 3;
/**
 * How many pixels must change for a control that shows nothing itself while something else is drawn for it: a line of
 * one pixel around the smallest target, 24x24 px. Its own box says nothing: it is one pixel, or a whole row.
 */
const SMALLEST_RING = 96;
/** The fields for which something else is often drawn, such as a switch. */
const TICK_BOXES = "[type='checkbox'], [type='radio']";

/** Finds each control that looks the same, or nearly the same, with and without the focus. */
export function findHiddenFocus(screen: Element): Promise<readonly string[]> {
  const start = document.activeElement;
  return keepScroll(screen, async () => {
    const faults: string[] = [];
    for await (const stop of walkWithTab(screen)) {
      // A box that scrolls can be a stop too, so that keys can scroll it. It is no control.
      if (stop.matches(CONTROLS)) faults.push(...(await judge(stop)));
    }
    if (isStop(start)) start.focus();
    return faults;
  });
}

async function judge(control: Stop): Promise<readonly string[]> {
  await settle();
  const focused = await readWindow();
  control.blur();
  await settle();
  const plain = await readWindow();
  control.focus({ preventScroll: true });
  const changed = [...pixelsIn(placeOfRing(control))].filter((pixel) =>
    isStrongChange(pixel, focused, plain),
  ).length;
  const needed = isDrawn(control) && !isClear(control) ? lengthAround(control) : SMALLEST_RING;
  if (changed >= needed) return [];
  return [
    `${nameOf(control)} hardly shows that it has the focus: ${String(changed)} of ${String(needed)} pixels change ` +
      `with a contrast of ${String(NEEDED_CONTRAST)}. Give it the ring of the look, and room for it.`,
  ];
}

/** The ring of a field can also stand around its label, or around what is drawn for the field in there. */
function placeOfRing(control: Stop): DOMRect {
  const label = isField(control) ? control.labels?.[0] : undefined;
  const boxes = [control, label ?? control].map((one) => one.getBoundingClientRect());
  const left = Math.min(...boxes.map((box) => box.left)) - REACH;
  const top = Math.min(...boxes.map((box) => box.top)) - REACH;
  const right = Math.max(...boxes.map((box) => box.right)) + REACH;
  const bottom = Math.max(...boxes.map((box) => box.bottom)) + REACH;
  return new DOMRect(left, top, right - left, bottom - top);
}

/** A tick box or radio button without any look can lie over its whole row, so that all of the row takes the press. */
function isClear(control: Stop): boolean {
  if (!control.matches(TICK_BOXES)) return false;
  const style = getComputedStyle(control);
  const hasBorder = control.clientTop > 0;
  return style.appearance === "none" && !hasGround(style) && !hasBorder;
}

/** A line of one pixel around the control. A thicker ring may lose a part of itself at the edge of the page. */
function lengthAround(control: Stop): number {
  const { width, height } = control.getBoundingClientRect();
  return Math.round(2 * (width + height));
}

function isStrongChange(pixel: Pixel, focused: Picture, plain: Picture): boolean {
  const [now, before] = [brightnessAt(focused, pixel), brightnessAt(plain, pixel)];
  if (now === undefined || before === undefined) return false;
  return contrastOf(now, before) >= NEEDED_CONTRAST;
}
