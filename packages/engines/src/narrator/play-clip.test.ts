// What the player of the clips tells, over an `<audio>` that is made up.
import { expect, it, vi } from "vitest";
import { type ClipHears, createClipPlayer } from "./play-clip.ts";

class MadeUpSound extends EventTarget {
  src = "";
  ended = false;
  playbackRate = 1;
  readonly play = vi.fn(() => Promise.resolve());
  readonly pause = vi.fn(() => this.dispatchEvent(new Event("pause")));
  readonly removeAttribute = vi.fn();
}

function createBench() {
  const sound = new MadeUpSound();
  const hears = { began: vi.fn(), ended: vi.fn(), failed: vi.fn(), interrupted: vi.fn() };
  const player = createClipPlayer(sound as unknown as HTMLAudioElement);
  return { sound, player, hears: hears satisfies ClipHears };
}

it("plays a clip as fast as it is asked to, and tells when it begins and ends", () => {
  const { sound, player, hears } = createBench();
  player.play(new Blob(["a"]), 1.5, hears);
  sound.dispatchEvent(new Event("playing"));
  sound.dispatchEvent(new Event("ended"));
  expect(sound.playbackRate).toBe(1.5);
  expect(hears.began).toHaveBeenCalledOnce();
  expect(hears.ended).toHaveBeenCalledOnce();
});

it("tells of a pause that the device has made, and of none of its own", () => {
  const { sound, player, hears } = createBench();
  player.play(new Blob(["a"]), 1, hears);
  sound.pause();
  expect(hears.interrupted).toHaveBeenCalledOnce();
  player.play(new Blob(["b"]), 1, hears);
  player.hush();
  expect(hears.interrupted).toHaveBeenCalledOnce();
});

it("tells when the browser refuses to play", async () => {
  const { sound, player, hears } = createBench();
  sound.play.mockRejectedValue(new Error("NotAllowedError"));
  player.play(new Blob(["a"]), 1, hears);
  await vi.waitFor(() => {
    expect(hears.failed).toHaveBeenCalledOnce();
  });
});
