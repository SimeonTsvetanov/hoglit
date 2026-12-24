// What lies on a page, dragged with a real mouse in every browser: the events are then the browser's own, in its own order.
// It does not show what a browser opens by itself, because none opens what comes from the same page: that is outside.spec.ts.
// What depends on the place alone, such as which drops belong to a field, is played.
import type { Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";

for (const [what, handle] of [
  ["a link", "#link"],
  ["a picture", "#picture"],
] as const) {
  test(`${what} dragged out of the page is refused, and hovers until it is let go`, async ({
    page,
  }) => {
    await page.goto("/files/");
    const received = await page.evaluateHandle(() => window.filesPage.listen());
    await page.locator(handle).dragTo(page.locator("#place"));
    await expect
      .poll(() => received.evaluate(({ refused }) => refused))
      .toEqual(["NO_FILE_DROPPED"]);
    expect(await received.evaluate(({ files, hovers }) => ({ files, hovers }))).toEqual({
      files: [],
      hovers: [true, false],
    });
    expect(new URL(page.url()).pathname).toBe("/files/");
    expect(page.context().pages()).toHaveLength(1);
  });
}

/** An element that a test makes. */
interface Place {
  readonly tag: string;
  readonly attributes: Readonly<Record<string, string>>;
}

/**
 * Plays an event of a drag over an element that is made for it, and tells whether the page kept the browser from acting.
 *
 * @param place - The element, with its attributes.
 * @param held - The text for each type; a file for the type "Files".
 */
const play = (
  page: Page,
  type: "dragenter" | "dragover" | "drop",
  place: Place,
  held: Readonly<Record<string, string>>,
): Promise<boolean> =>
  page.evaluate(
    ([name, { tag, attributes }, texts]) => {
      const data = new DataTransfer();
      for (const [kind, text] of Object.entries(texts)) {
        if (kind === "Files") data.items.add(new File([text], "walden.epub"));
        else data.setData(kind, text);
      }
      const over = document.createElement(tag);
      for (const [attribute, value] of Object.entries(attributes)) {
        over.setAttribute(attribute, value);
      }
      document.body.append(over);
      const options = { bubbles: true, cancelable: true, dataTransfer: data };
      return !over.dispatchEvent(new DragEvent(name, options));
    },
    [type, place, held] as const,
  );

const element = (tag: string, attributes: Place["attributes"] = {}): Place => ({ tag, attributes });
const TEXT = { "text/plain": "A text" };
const LINK = { "text/plain": "https://example.com/", "text/uri-list": "https://example.com/" };

// Whatever is not left to a field is kept from the browser, which might open it.
for (const [what, place, held, isKept] of [
  ["a text over a text field", element("input"), TEXT, false],
  ["a text over a field of several lines", element("textarea"), TEXT, false],
  ["a text over a part that can be edited", element("b", { contenteditable: "" }), TEXT, false],
  ["a link over a text field, which takes its address", element("input"), LINK, false],
  ["a text over a field that can only be read", element("input", { readonly: "" }), TEXT, true],
  ["a text over a box to tick", element("input", { type: "checkbox" }), TEXT, true],
  ["a link over a date", element("input", { type: "date" }), LINK, true],
  ["a link over a month", element("input", { type: "month" }), LINK, true],
  ["a link over a week", element("input", { type: "week" }), LINK, true],
  ["a link over a time", element("input", { type: "time" }), LINK, true],
  ["a link over a date with a time", element("input", { type: "datetime-local" }), LINK, true],
  ["what has no text, over a text field", element("input"), { "text/html": "<b>A part</b>" }, true],
  // Only some systems add the path of a file as a text.
  [
    "a file that comes with a text, over a text field",
    element("input"),
    { ...TEXT, Files: "I" },
    true,
  ],
] as const) {
  test(`${what} is ${isKept ? "kept from the browser" : "left to the field"}`, async ({ page }) => {
    await page.goto("/files/");
    const received = await page.evaluateHandle(() => window.filesPage.listen());
    // Each of the two could show the reader that it can be dropped here.
    for (const type of ["dragenter", "dragover"] as const) {
      expect(await play(page, type, place, held)).toBe(isKept);
    }
    expect(await received.evaluate(({ hovers }) => hovers)).toEqual(isKept ? [true] : []);
    expect(await play(page, "drop", place, held)).toBe(isKept);
  });
}

test("a receiver that throws does not give the drop back to the browser", async ({ page }) => {
  await page.goto("/files/");
  const thrown = await page.evaluateHandle(() => {
    const messages: string[] = [];
    window.addEventListener("error", (event) => {
      messages.push(event.message);
      event.preventDefault(); // or the test would fail for the error that it asks for
    });
    window.filesPage.files.receiveWith({
      receive: () => undefined,
      hover: (isOver) => {
        if (!isOver) throw new Error("A mistake of the screen");
      },
    });
    return messages;
  });
  const place = element("p");
  await play(page, "dragenter", place, TEXT);
  expect(await play(page, "drop", place, TEXT)).toBe(true);
  expect(await thrown.jsonValue()).toEqual([expect.stringContaining("A mistake of the screen")]);
});
