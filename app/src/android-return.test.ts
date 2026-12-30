// What the Android app says of its open screens, and what it does with the answer. That Kotlin starts a page anew that has ended is
// seen on a phone: tests/e2e/android/installed-app.spec.ts.
import { beforeEach, expect, it, vi } from "vitest";
import { rememberScreens, returnToScreens } from "./android-return.ts";
import { followScreens, reopenScreens } from "./shell/layers/index.ts";

vi.mock("./shell/layers/index.ts", () => ({ followScreens: vi.fn(), reopenScreens: vi.fn() }));

const nativePromise =
  vi.fn<(plugin: string, method: string, options: object) => Promise<unknown>>();
const warn = vi.fn<(...said: unknown[]) => void>();
beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "warn").mockImplementation(warn);
});

it("opens what was open", async () => {
  nativePromise.mockResolvedValue({ screens: "[1]" });
  await returnToScreens({ nativePromise });
  expect(nativePromise).toHaveBeenCalledWith("Return", "last", {});
  expect(reopenScreens).toHaveBeenCalledExactlyOnceWith("[1]");
});

it.each([
  ["nothing was open", () => Promise.resolve({ screens: null }), 0],
  ["Kotlin does not answer", () => Promise.reject(new Error("no")), 1],
])("begins as always when %s", async (_, answer, warnings) => {
  nativePromise.mockImplementation(answer);
  await returnToScreens({ nativePromise });
  expect(reopenScreens).not.toHaveBeenCalled();
  expect(warn).toHaveBeenCalledTimes(warnings);
});

it("tells Kotlin what is open", () => {
  nativePromise.mockResolvedValue(undefined);
  rememberScreens({ nativePromise });
  vi.mocked(followScreens).mock.calls[0]?.[0]("[2]");
  expect(nativePromise).toHaveBeenCalledWith("Return", "keep", { screens: "[2]" });
});
