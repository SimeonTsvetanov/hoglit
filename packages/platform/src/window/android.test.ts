// The whole screen on a phone, as far as the page has a part in it. What the phone does is tried on one: tests/e2e/android.
import { expect, it, vi } from "vitest";
import { createAndroidWindow, type WindowBridge } from "./android.ts";
import { createMadeUpWindow } from "./test/made-up-window.ts";

async function open(turn: () => Promise<void>) {
  const nativePromise = vi.fn<WindowBridge["nativePromise"]>((_, method) =>
    method === "readFullScreen" ? Promise.resolve({ isOn: true }) : turn(),
  );
  const screen = await createAndroidWindow(
    { nativePromise },
    createMadeUpWindow().body,
  ).openFullScreen();
  if (screen === undefined) throw new Error("A phone always has the choice.");
  return { screen, nativePromise };
}

it("is as the phone kept it, and tells whoever listens when the reader turns it", async () => {
  const { screen, nativePromise } = await open(() => Promise.resolve());
  const onChange = vi.fn();
  screen.subscribe(onChange);
  expect(screen.isOn()).toBe(true);
  await screen.turn(false);
  expect(nativePromise).toHaveBeenLastCalledWith("Bars", "turnFullScreen", { isOn: false });
  expect([screen.isOn(), onChange.mock.calls.length]).toEqual([false, 1]);
});

it("stays as it was when the phone refuses", async () => {
  const warn = vi.spyOn(console, "warn").mockReturnValue();
  const { screen } = await open(() => Promise.reject(new Error("No window.")));
  await screen.turn(false);
  expect(screen.isOn()).toBe(true);
  expect(warn).toHaveBeenCalledOnce();
  warn.mockRestore();
});
