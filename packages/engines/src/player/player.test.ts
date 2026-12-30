// The player over an element that a test moves. How a real browser plays is tried in tests/e2e/pages/app.
import type { Recording } from "@app/core/contracts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { openPlayer } from "./player.ts";
import { AS_RECORDED } from "./recording-sound.ts";

const RECORDING: Recording = {
  seconds: 100,
  chapters: [],
  parts: [
    { from: 10, to: 20, mediaType: "audio/mpeg", seconds: 60 },
    { from: 20, to: 40, mediaType: "audio/mp4", seconds: 40 },
  ],
};

/** An `<audio>` whose time stands still until a test moves it. */
class MadeUpSound extends EventTarget {
  src = "";
  currentTime = 0;
  playbackRate = 1;
  defaultPlaybackRate = 1;
  volume = 1;
  preload = "";
  preservesPitch = false;
  readyState = 4;
  seeking = false;
  ended = false;
  error: unknown = null;
  readonly play = vi.fn(() => Promise.resolve());
  readonly pause = vi.fn();
  readonly load = vi.fn();
  removeAttribute(): void {
    this.src = "";
  }
  moveTo(seconds: number): void {
    this.currentTime = seconds;
    this.dispatchEvent(new Event("timeupdate"));
  }
}

const slices: Blob[] = [];
let addresses: string[] = [];

beforeEach(() => {
  slices.length = 0;
  addresses = [];
  vi.spyOn(URL, "createObjectURL").mockImplementation((part) => {
    slices.push(part as Blob);
    const address = `blob:${String(slices.length)}`;
    addresses.push(address);
    return address;
  });
  vi.spyOn(URL, "revokeObjectURL").mockImplementation((address) => {
    addresses = addresses.filter((one) => one !== address);
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

function open(own: Partial<Parameters<typeof openPlayer>[0]> = {}) {
  const sound = new MadeUpSound();
  const path = { measure: vi.fn(() => 0.1), lift: vi.fn(), open: vi.fn(), close: vi.fn() };
  const lead = vi.fn(() => path);
  const player = openPlayer(
    {
      recording: RECORDING,
      file: new Blob(["x".repeat(40)]),
      startAt: 0,
      speed: 1,
      sound: AS_RECORDED,
      ...own,
    },
    // because the player asks for nothing that this one has not
    { sound: sound as unknown as HTMLAudioElement, lead },
  );
  return { sound, player, path, lead };
}

describe("a player", () => {
  it("begins in the part in which the place lies, silent, with the speed and the pitch kept", () => {
    const { sound, player } = open({ startAt: 75, speed: 1.5 });
    expect(slices.map(({ size, type }) => [size, type])).toEqual([[20, "audio/mp4"]]);
    expect(sound).toMatchObject({ currentTime: 15, playbackRate: 1.5, preservesPitch: true });
    expect(player.current()).toMatchObject({ position: 75, isPlaying: false });
    expect(sound.play).not.toHaveBeenCalled();
  });

  it("goes from one part into the next, and says when all is over", () => {
    const { sound, player } = open({ speed: 2 });
    player.play();
    sound.moveTo(59);
    expect(player.current().position).toBe(59);
    sound.dispatchEvent(new Event("ended"));
    expect(player.current()).toMatchObject({ position: 60, isPlaying: true });
    expect(sound).toMatchObject({ currentTime: 0, playbackRate: 2 });
    expect(addresses).toHaveLength(1); // that of the part before is given back
    sound.dispatchEvent(new Event("ended"));
    expect(player.current()).toMatchObject({ position: 100, isPlaying: false, isAtEnd: true });
    player.play();
    expect(player.current()).toMatchObject({ position: 0, isPlaying: true });
  });

  it("hears that the device paused it", () => {
    const { sound, player } = open();
    const hear = vi.fn();
    player.subscribe(hear);
    player.play();
    sound.dispatchEvent(new Event("pause"));
    expect(player.current().isPlaying).toBe(false);
    expect(hear).toHaveBeenCalledTimes(2);
  });

  it("says when the browser cannot play it, and tries again with a new address", () => {
    const { sound, player } = open({ startAt: 5 });
    player.play();
    sound.dispatchEvent(new Event("error"));
    expect(player.current()).toMatchObject({
      isPlaying: false,
      failure: { code: "SOUND_NOT_PLAYED" },
    });
    player.play();
    expect(player.current()).toMatchObject({ isPlaying: true, failure: undefined, position: 5 });
    expect(slices).toHaveLength(2);
  });

  it("keeps the speed between half and three times", () => {
    const { sound, player } = open({ speed: 9 });
    expect(sound.playbackRate).toBe(3);
    player.setSpeed(0.1);
    expect(sound.playbackRate).toBe(0.5);
  });

  it("lets the file go when it is closed, and is silent for good", () => {
    const { sound, player } = open();
    player.play();
    player.close();
    player.play();
    player.goTo(50);
    expect(sound.pause).toHaveBeenCalled();
    expect(sound.play).toHaveBeenCalledOnce();
    expect(addresses).toEqual([]);
    expect(sound.src).toBe("");
  });
});

describe("the sound of a recording", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("goes through no graph as long as it is wanted as it was recorded", () => {
    const { player, lead } = open();
    player.play();
    player.setSound(AS_RECORDED);
    expect(lead).not.toHaveBeenCalled();
  });

  it("is made louder from the first play on, and stays in the one graph afterwards", () => {
    const { player, path, lead } = open({ sound: { skipsSilence: false, louderBy: 6 } });
    expect(lead).not.toHaveBeenCalled(); // a browser wants a tap first
    player.play();
    expect(path.lift).toHaveBeenLastCalledWith(6);
    expect(path.open).toHaveBeenCalled();
    player.setSound({ skipsSilence: false, louderBy: 99 });
    expect(path.lift).toHaveBeenLastCalledWith(12);
    player.setSound(AS_RECORDED);
    expect(path.lift).toHaveBeenLastCalledWith(0);
    expect(lead).toHaveBeenCalledOnce();
    player.close();
    expect(path.close).toHaveBeenCalledOnce();
  });

  it("hurries through a pause, and is back at its speed with the voice", () => {
    const { sound, player, path } = open({
      speed: 1.5,
      sound: { skipsSilence: true, louderBy: 0 },
    });
    player.play();
    vi.advanceTimersByTime(1_000);
    expect(sound.playbackRate).toBe(1.5);
    path.measure.mockReturnValue(0);
    vi.advanceTimersByTime(400);
    expect(sound.playbackRate).toBe(4);
    expect(player.current().speed).toBe(1.5);
    path.measure.mockReturnValue(0.1);
    vi.advanceTimersByTime(20);
    expect(sound.playbackRate).toBe(1.5);
  });

  it.each([
    ["a sound that fades out", { volume: 0.5 }],
    ["a sound that is on its way", { readyState: 2 }],
    ["a jump", { seeking: true }],
  ])("takes %s for no pause", (_, state) => {
    const { sound, player, path } = open({ sound: { skipsSilence: true, louderBy: 0 } });
    player.play();
    path.measure.mockReturnValue(0);
    Object.assign(sound, state);
    vi.advanceTimersByTime(1_000);
    expect(sound.playbackRate).toBe(1);
  });

  it("does not listen while it stands still, nor when the pauses may stay", () => {
    const { sound, player, path } = open({ sound: { skipsSilence: true, louderBy: 0 } });
    player.play();
    path.measure.mockReturnValue(0);
    vi.advanceTimersByTime(400);
    player.pause();
    expect(sound.playbackRate).toBe(1);
    path.measure.mockClear();
    vi.advanceTimersByTime(400);
    player.setSound(AS_RECORDED);
    player.play();
    vi.advanceTimersByTime(400);
    expect(path.measure).not.toHaveBeenCalled();
  });
});
