// What the Android app says about the bars above and below it. Whether the phone follows is seen on one: tests/e2e/android.
import { beforeEach, expect, it, vi } from "vitest";
import { colourSystemBars } from "./android-bars.ts";

const nativePromise = vi.fn<(plugin: string, method: string, options: object) => Promise<void>>();
let give: (colour: string) => void;

beforeEach(() => {
  nativePromise.mockReset().mockResolvedValue();
  let content = "#fcbbb7";
  vi.stubGlobal("document", { querySelector: () => ({ getAttribute: () => content }) });
  vi.stubGlobal(
    "MutationObserver",
    class {
      constructor(onChange: () => void) {
        give = (colour) => {
          content = colour;
          onChange();
        };
      }
      observe = vi.fn();
    },
  );
});

it("gives the bars the colour of the page and signs that can be read on it, again after every change", () => {
  colourSystemBars({ nativePromise });
  give("#3c174a");
  give("#111"); // a page of a book, in the short form
  expect(nativePromise.mock.calls).toEqual([
    ["SystemBars", "setStyle", { style: "LIGHT" }],
    ["Bars", "paint", { colour: "#fcbbb7" }],
    ["SystemBars", "setStyle", { style: "DARK" }],
    ["Bars", "paint", { colour: "#3c174a" }],
    ["SystemBars", "setStyle", { style: "DARK" }],
    ["Bars", "paint", { colour: "#111111" }],
  ]);
});
