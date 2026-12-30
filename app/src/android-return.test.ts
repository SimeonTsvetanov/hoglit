// What the Android app says of its open screens, and what it does with the answer. That Kotlin starts a page anew that has ended is
// seen on a phone: tests/e2e/android/installed-app.spec.ts.
import { beforeEach, expect, it, vi } from "vitest";
import { followReader, returnToScreens } from "./android-return.ts";
import {
  findToContinue,
  followScreens,
  isScreenOpen,
  openScreen,
  reopenScreens,
} from "./shell/layers/index.ts";
import type { Registry } from "./shell/registry/index.ts";

vi.mock("./shell/layers/index.ts", () => ({
  findToContinue: vi.fn(),
  followScreens: vi.fn(),
  isScreenOpen: vi.fn(),
  openScreen: vi.fn(),
  reopenScreens: vi.fn(),
}));

const registry = {} as unknown as Registry; // only handed on
const BOOK = { name: "full.reader", bookId: "9f" } as const;

const nativePromise =
  vi.fn<(plugin: string, method: string, options: object) => Promise<unknown>>();
const nativeCallback =
  vi.fn<(plugin: string, method: string, options: object, onAsked: () => void) => void>();
const bridge = { nativePromise, nativeCallback };
const warn = vi.fn<(...said: unknown[]) => void>();
beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "warn").mockImplementation(warn);
});

it("opens what was open", async () => {
  nativePromise.mockResolvedValue({ screens: "[1]", isAsked: false });
  await returnToScreens(bridge, registry);
  expect(nativePromise).toHaveBeenCalledWith("Return", "last", {});
  expect(reopenScreens).toHaveBeenCalledExactlyOnceWith("[1]");
});

it("begins with the book when the widget was asked for it", async () => {
  nativePromise.mockResolvedValue({ screens: "[1]", isAsked: true });
  vi.mocked(findToContinue).mockResolvedValue(BOOK);
  await returnToScreens(bridge, registry);
  expect(reopenScreens).toHaveBeenCalledExactlyOnceWith(JSON.stringify([BOOK]));
});

it("opens what was open when no book is begun", async () => {
  nativePromise.mockResolvedValue({ screens: "[1]", isAsked: true });
  await returnToScreens(bridge, registry);
  expect(reopenScreens).toHaveBeenCalledExactlyOnceWith("[1]");
});

it.each([
  ["nothing was open", () => Promise.resolve({ screens: null, isAsked: false }), 0],
  ["Kotlin does not answer", () => Promise.reject(new Error("no")), 1],
])("begins as always when %s", async (_, answer, warnings) => {
  nativePromise.mockImplementation(answer);
  await returnToScreens(bridge, registry);
  expect(reopenScreens).not.toHaveBeenCalled();
  expect(warn).toHaveBeenCalledTimes(warnings);
});

it("tells Kotlin what is open", () => {
  nativePromise.mockResolvedValue(undefined);
  followReader(bridge, registry);
  vi.mocked(followScreens).mock.calls[0]?.[0]("[2]");
  expect(nativePromise).toHaveBeenCalledWith("Return", "keep", { screens: "[2]" });
});

it("opens the book when the widget is asked for it, unless one is open", async () => {
  vi.mocked(findToContinue).mockResolvedValue(BOOK);
  followReader(bridge, registry);
  const ask = nativeCallback.mock.calls[0]?.[3];
  ask?.();
  await vi.waitFor(() => {
    expect(openScreen).toHaveBeenCalledExactlyOnceWith("full.reader", BOOK);
  });
  vi.mocked(isScreenOpen).mockReturnValue(true);
  ask?.();
  await vi.waitFor(() => {
    expect(isScreenOpen).toHaveBeenCalledTimes(2);
  });
  expect(openScreen).toHaveBeenCalledOnce();
});
