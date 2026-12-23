// The check "focusRing": who uses keys sees where he is (WCAG 2.2 AA, 2.4.7 and 1.4.11).
import { contrastOf } from "./colour.ts";
import { CONTROLS, nameOf } from "./drawn.ts";
import { keepScroll } from "./holders.ts";
import { brightnessAt, type Picture, pixelsIn, readWindow } from "./picture.ts";
import { isStop, type Stop, walkWithTab } from "./tab-walk.ts";
import { settle } from "./waiting.ts";

/** How far outside its control a ring is looked for, in CSS pixels. */
const REACH = 8;
const NEEDED_CONTRAST = 3;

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
  const { left, top, width, height } = control.getBoundingClientRect();
  const around = new DOMRect(left - REACH, top - REACH, width + 2 * REACH, height + 2 * REACH);
  const changed = pixelsIn(around).filter((pixel) => isStrongChange(pixel, focused, plain)).length;
  // A line of one pixel around the control. A thicker ring may lose a part of itself at the edge of the page.
  const needed = Math.round(2 * (width + height));
  if (changed >= needed) return [];
  return [
    `${nameOf(control)} hardly shows that it has the focus: ${String(changed)} of ${String(needed)} pixels change ` +
      `with a contrast of ${String(NEEDED_CONTRAST)}. Give it the ring of the look, and room for it.`,
  ];
}

function isStrongChange(pixel: DOMPoint, focused: Picture, plain: Picture): boolean {
  const [now, before] = [brightnessAt(focused, pixel), brightnessAt(plain, pixel)];
  if (now === undefined || before === undefined) return false;
  return contrastOf(now, before) >= NEEDED_CONTRAST;
}
