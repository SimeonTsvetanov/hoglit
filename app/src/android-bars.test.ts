// What the Android app says about the signs above and below it. Whether the phone follows is seen on one: tests/e2e/android.
import { beforeEach, expect, it, vi } from "vitest";
import { colourSystemBars } from "./android-bars.ts";

const nativePromise = vi.fn<(plugin: string, method: string, options: object) => Promise<void>>();
let changeLook: (look: string) => void;

beforeEach(() => {
  nativePromise.mockResolvedValue();
  const dataset: Record<string, string> = { look: "glass" };
  vi.stubGlobal("document", { documentElement: { dataset } });
  vi.stubGlobal(
    "MutationObserver",
    class {
      constructor(onChange: () => void) {
        changeLook = (look) => {
          dataset["look"] = look;
          onChange();
        };
      }
      observe = vi.fn();
    },
  );
});

it("says how light the look is, and again after every change", () => {
  vi.stubGlobal("window", { Capacitor: { nativePromise } });
  colourSystemBars();
  changeLook("dusk");
  expect(nativePromise.mock.calls).toEqual([
    ["SystemBars", "setStyle", { style: "LIGHT" }],
    ["SystemBars", "setStyle", { style: "DARK" }],
  ]);
});

it("does nothing in a page that is not in the Android app", () => {
  vi.stubGlobal("window", {});
  expect(colourSystemBars).not.toThrow();
});
