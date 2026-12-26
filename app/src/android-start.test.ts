// What the Android app says when it starts. Whether the phone goes over to the page without a jump is seen on one:
// android/try-on-emulator.sh.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { followStart } from "./android-start.ts";

const nativePromise = vi.fn<(plugin: string, method: string, options: object) => Promise<void>>();
const decode = vi.fn<() => Promise<void>>();
let changeLook: (look: string) => void;

/** A page with this look, and with a hedgehog at its start or without one. */
function openPage(picture: object | null): void {
  const page = { dataset: { look: "glass" } };
  vi.stubGlobal("document", { documentElement: page, querySelector: () => picture });
  vi.stubGlobal(
    "MutationObserver",
    class {
      constructor(onChange: () => void) {
        changeLook = (look) => {
          page.dataset.look = look;
          onChange();
        };
      }
      observe = vi.fn();
    },
  );
}

beforeEach(() => {
  nativePromise.mockReset().mockResolvedValue();
  decode.mockReset().mockResolvedValue();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

it("says how wide the hedgehog is, as soon as it can be drawn", async () => {
  openPage({ offsetWidth: 152, decode });
  followStart({ nativePromise });
  await vi.waitFor(() => {
    expect(nativePromise).toHaveBeenCalledWith("Start", "shown", { ball: 142 });
  });
});

it("says that the page is there also without a hedgehog, or Android would cover it for seconds", async () => {
  openPage(null);
  followStart({ nativePromise });
  await vi.waitFor(() => {
    expect(nativePromise).toHaveBeenCalledWith("Start", "shown", { ball: 0 });
  });
});

it("says it also when the hedgehog cannot be drawn", async () => {
  decode.mockRejectedValue(new Error("broken"));
  openPage({ offsetWidth: 152, decode });
  followStart({ nativePromise });
  await vi.waitFor(() => {
    expect(nativePromise).toHaveBeenCalledWith("Start", "shown", { ball: 0 });
  });
});

it("keeps the look for the next start, again after every change", () => {
  openPage(null);
  followStart({ nativePromise });
  changeLook("dusk");
  const kept = nativePromise.mock.calls.filter(([, method]) => method === "keepLook");
  expect(kept.map(([, , options]) => options)).toEqual([{ look: "glass" }, { look: "dusk" }]);
});
