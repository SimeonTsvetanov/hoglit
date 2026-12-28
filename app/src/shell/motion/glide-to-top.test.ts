import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from "vitest";
import { isStill } from "../look/index.ts";
import { glideToTop } from "./glide-to-top.ts";
import { createMadeUpFrames, type MadeUpFrames } from "./test/made-up-frames.ts";

// Whether anything may move is read from the styles, which Node has not. Here it may, unless a test says otherwise.
vi.mock("../look/index.ts", () => ({ isStill: vi.fn(() => false) }));

/** A box of the page, as far as a glide looks at it. */
interface BoxOfTest {
  scrollTop: number;
  readonly parentElement: BoxOfTest | null;
}

const boxAt = (scrollTop: number, parentElement: BoxOfTest | null = null): BoxOfTest => ({
  scrollTop,
  parentElement,
});

/** Starts the glide around something that lies in this box. */
const glideIn = (box: BoxOfTest): (() => void) => glideToTop(boxAt(0, box) as unknown as Element); // because a glide reads no more of the page than these two

let frames: MadeUpFrames;
let page: EventTarget;
let listening: MockInstance<EventTarget["addEventListener"]>;
beforeEach(() => {
  vi.mocked(isStill).mockReturnValue(false); // an answer given in one test stays for the next ones otherwise
  frames = createMadeUpFrames();
  for (const [name, own] of Object.entries(frames.globals)) {
    vi.stubGlobal(name, own);
  }
  page = new EventTarget();
  listening = vi.spyOn(page, "addEventListener");
  vi.stubGlobal("window", page);
});

// A glide that is over, or was ended, asks for no frame.
afterEach(() => {
  expect(frames.waiting()).toBe(0);
});

/** Counts what a glide still hears of the reader: every listener goes with its signal. */
const heard = (): number =>
  listening.mock.calls.filter(
    ([, , how]) => typeof how === "object" && how.signal?.aborted === false,
  ).length;

/** Draws frames of 16 ms and returns where the box stands after each. */
function drawFrames(box: BoxOfTest, count: number): number[] {
  return Array.from({ length: count }, () => {
    frames.drawNext(16);
    return box.scrollTop;
  });
}

describe("glideToTop", () => {
  it("glides the nearest box around the element that is away from its top, and no other", () => {
    const outer = boxAt(500);
    const list = boxAt(300, outer);
    const row = boxAt(0, list);
    const inside = boxAt(40, row);
    glideToTop(inside as unknown as Element);
    frames.drawNext(400);
    expect(list.scrollTop).toBe(0);
    expect(outer.scrollTop).toBe(500);
    expect(inside.scrollTop).toBe(40); // it asks what scrolls around the element, not the element
  });

  it("does nothing when everything around it is at its top", () => {
    const list = boxAt(0, boxAt(0));
    const end = glideIn(list);
    expect(frames.waiting()).toBe(0);
    expect(listening).not.toHaveBeenCalled();
    end();
    expect(list.scrollTop).toBe(0);
  });

  it("comes nearer with every frame, in smaller and smaller steps, and is at the top after 400 ms", () => {
    const list = boxAt(300);
    glideIn(list);
    const places = [300, ...drawFrames(list, 25)]; // 25 frames of 16 ms are 400 ms
    const steps = places.slice(1).map((place, frame) => (places[frame] ?? 0) - place);
    for (const [frame, step] of steps.entries()) {
      expect(step).toBeGreaterThan(0);
      expect(step).toBeLessThan(steps[frame - 1] ?? Infinity);
    }
    expect(places.at(-2)).toBeGreaterThan(0);
    expect(places.at(-1)).toBe(0);
    expect(heard()).toBe(0);
  });

  it("stops at the top when a frame comes late", () => {
    const list = boxAt(300);
    glideIn(list);
    frames.drawNext(100);
    frames.drawNext(5000);
    expect(list.scrollTop).toBe(0);
  });

  it("is at the top at once when nothing may move", () => {
    vi.mocked(isStill).mockReturnValue(true);
    const list = boxAt(300);
    glideIn(list);
    expect(list.scrollTop).toBe(0);
    expect(frames.waiting()).toBe(0);
    expect(heard()).toBe(0);
  });

  it.each(["pointerdown", "wheel", "keydown", "touchmove"])(
    "is ended where it is by a %s of the reader",
    (touch) => {
      const list = boxAt(300);
      glideIn(list);
      expect(heard()).toBe(4);
      const place = drawFrames(list, 6).at(-1);
      expect(place).toBeGreaterThan(0);
      expect(place).toBeLessThan(300);
      page.dispatchEvent(new Event(touch));
      expect(frames.waiting()).toBe(0);
      expect(heard()).toBe(0);
      list.scrollTop = 250; // the reader scrolls on
      frames.drawNext(16);
      expect(list.scrollTop).toBe(250);
    },
  );
});

describe("the function that glideToTop returns", () => {
  it("ends the glide where it is, and it hears the reader no more", () => {
    const list = boxAt(300);
    const end = glideIn(list);
    const place = drawFrames(list, 6).at(-1);
    expect(place).toBeGreaterThan(0);
    expect(place).toBeLessThan(300);
    end();
    expect(frames.waiting()).toBe(0);
    expect(heard()).toBe(0);
    frames.drawNext(400);
    expect(list.scrollTop).toBe(place);
  });

  it("does nothing when the glide is over, also while another one runs", () => {
    const first = boxAt(300);
    const end = glideIn(first);
    frames.drawNext(400);
    const second = boxAt(200);
    glideIn(second);
    end();
    end();
    frames.drawNext(400);
    expect(second.scrollTop).toBe(0);
  });
});
