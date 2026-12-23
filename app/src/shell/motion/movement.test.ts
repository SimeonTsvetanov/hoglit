import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isStill } from "../look/index.ts";
import { type Movement, startMovement } from "./movement.ts";
import { createMadeUpFrames, type MadeUpFrames } from "./test/made-up-frames.ts";

// Whether anything may move is read from the styles, which Node has not. Here it may, unless a test says otherwise.
vi.mock("../look/index.ts", () => ({ isStill: vi.fn(() => false) }));

let frames: MadeUpFrames;
beforeEach(() => {
  frames = createMadeUpFrames();
  for (const [name, own] of Object.entries(frames.globals)) vi.stubGlobal(name, own);
});

// The rule that matters most, asked after every test: at rest no frame is asked for.
afterEach(() => {
  expect(frames.waiting()).toBe(0);
});

/** Returns a movement that lasts 100 ms, and the times it was drawn at. */
function lastingMovement(): { readonly movement: Movement; readonly drawnAt: number[] } {
  const drawnAt: number[] = [];
  return {
    drawnAt,
    movement: (elapsedMs) => {
      drawnAt.push(elapsedMs);
      return elapsedMs < 100 ? "moving" : "still";
    },
  };
}

describe("startMovement", () => {
  it("draws the movement with the time since its start, until it is still", () => {
    const { movement, drawnAt } = lastingMovement();
    startMovement(movement);
    for (const afterMs of [16, 16, 100]) frames.drawNext(afterMs);
    expect(drawnAt).toEqual([16, 32, 132]);
  });

  it("asks for one frame at a time, however many movements run", () => {
    const first = lastingMovement();
    const second = lastingMovement();
    startMovement(first.movement);
    frames.drawNext(50);
    startMovement(second.movement);
    expect(frames.waiting()).toBe(1);
    frames.drawNext(50);
    expect(frames.waiting()).toBe(1);
    frames.drawNext(50);
    expect(first.drawnAt).toEqual([50, 100]);
    expect(second.drawnAt).toEqual([50, 100]);
  });

  it("gives no time before the start when the frame was due earlier", () => {
    const { movement, drawnAt } = lastingMovement();
    startMovement(movement);
    frames.drawNext(-3);
    frames.drawNext(103);
    expect(drawnAt).toEqual([0, 100]);
  });

  it("counts the same movement, started twice, as two", () => {
    const { movement, drawnAt } = lastingMovement();
    startMovement(movement);
    frames.drawNext(60);
    startMovement(movement);
    frames.drawNext(60);
    frames.drawNext(60);
    expect(drawnAt).toEqual([60, 120, 60, 120]);
  });

  it("draws a movement that starts during a frame in the next one", () => {
    const inner = lastingMovement();
    startMovement(() => {
      startMovement(inner.movement);
      return "still";
    });
    frames.drawNext(16);
    expect(inner.drawnAt).toEqual([]);
    expect(frames.waiting()).toBe(1);
    frames.drawNext(100);
    expect(inner.drawnAt).toEqual([100]);
  });
});

describe("the function that startMovement returns", () => {
  it("stops the movement where it is, and nothing else", () => {
    const stopped = lastingMovement();
    const other = lastingMovement();
    const stop = startMovement(stopped.movement);
    startMovement(other.movement);
    frames.drawNext(16);
    stop();
    frames.drawNext(100);
    expect(stopped.drawnAt).toEqual([16]);
    expect(other.drawnAt).toEqual([16, 116]);
  });

  it("takes back the frame that was asked for when nothing else moves", () => {
    const stop = startMovement(() => "moving");
    expect(frames.waiting()).toBe(1);
    stop();
    expect(frames.waiting()).toBe(0);
  });

  it("works from inside the movement, whatever the movement answers", () => {
    let drawn = 0;
    const stop = startMovement(() => {
      drawn += 1;
      stop();
      return "moving";
    });
    frames.drawNext(16);
    expect(frames.waiting()).toBe(0);
    expect(drawn).toBe(1);
  });

  it("works from inside another movement, before the stopped one is drawn", () => {
    const other = lastingMovement();
    // This runs only when a frame is drawn. By then `stopOther`, declared below, has its value.
    startMovement(() => {
      stopOther();
      return "still";
    });
    const stopOther = startMovement(other.movement);
    frames.drawNext(16);
    expect(other.drawnAt).toEqual([]);
  });

  it("does nothing when the movement is over, also while another one runs", () => {
    const stop = startMovement(() => "still");
    frames.drawNext(16);
    const { movement, drawnAt } = lastingMovement();
    startMovement(movement);
    stop();
    frames.drawNext(100);
    expect(drawnAt).toEqual([100]);
  });
});

describe("a movement that throws", () => {
  const bug = new Error("no boat");
  const failing: Movement = () => {
    throw bug;
  };

  it("is reported and stopped, and the others move on", () => {
    const report = vi.spyOn(console, "error").mockReturnValue(undefined);
    const other = lastingMovement();
    startMovement(failing);
    startMovement(other.movement);
    for (const afterMs of [16, 100]) frames.drawNext(afterMs);
    expect(other.drawnAt).toEqual([16, 116]);
    expect(report).toHaveBeenCalledExactlyOnceWith(
      "A movement given to startMovement failed and was stopped. The cause follows; repair that movement.",
      bug,
    );
  });

  it("does not reach the caller when nothing may move either", () => {
    const report = vi.spyOn(console, "error").mockReturnValue(undefined);
    vi.mocked(isStill).mockReturnValue(true);
    expect(() => startMovement(failing)).not.toThrow();
    expect(report).toHaveBeenCalledOnce();
  });
});

describe("when nothing may move", () => {
  it("draws the end once, at once, and asks for no frame", () => {
    vi.mocked(isStill).mockReturnValue(true);
    const { movement, drawnAt } = lastingMovement();
    const stop = startMovement(movement);
    expect(drawnAt).toEqual([Infinity]);
    expect(frames.waiting()).toBe(0);
    stop();
  });
});
