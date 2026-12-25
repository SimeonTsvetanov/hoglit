// A mouse that is dragged over the text of a book. In Chromium Playwright's own mouse never comes back from there: while a button
// is down it asks a script in every frame whether something is dragged, and the frame of a book runs none.
import type { Page } from "@playwright/test";

interface Point {
  readonly x: number;
  readonly y: number;
}

/** Presses the mouse at the first point, moves it over the others in small steps, and lets go at the last one. */
export async function dragMouse(
  page: Page,
  [from, ...path]: readonly [Point, ...Point[]],
): Promise<void> {
  const isChromium = page.context().browser()?.browserType().name() === "chromium";
  const send = isChromium ? await mouseOfProtocol(page) : mouseOfPlaywright(page);
  let at = from;
  await send("mousePressed", at);
  for (const next of path) {
    for (const part of [0.25, 0.5, 0.75, 1]) {
      const [x, y] = [at.x + (next.x - at.x) * part, at.y + (next.y - at.y) * part];
      await send("mouseMoved", { x, y });
    }
    at = next;
  }
  await send("mouseReleased", at);
}

type SendMouse = (
  type: "mousePressed" | "mouseMoved" | "mouseReleased",
  at: Point,
) => Promise<unknown>;

async function mouseOfProtocol(page: Page): Promise<SendMouse> {
  const session = await page.context().newCDPSession(page);
  return (type, { x, y }) =>
    session.send("Input.dispatchMouseEvent", {
      ...{ type, x, y, button: "left", clickCount: 1 },
      buttons: type === "mouseReleased" ? 0 : 1,
    });
}

function mouseOfPlaywright({ mouse }: Page): SendMouse {
  return async (type, { x, y }) => {
    await mouse.move(x, y);
    if (type === "mousePressed") await mouse.down();
    if (type === "mouseReleased") await mouse.up();
  };
}
