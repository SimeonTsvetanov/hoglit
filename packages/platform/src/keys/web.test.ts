import { beforeEach, describe, expect, it, vi } from "vitest";
import { KEYS_KIT, type KeysBench } from "./test/kit.ts";
import { createWebKeys } from "./web.ts";

/** An element of which the test says what it is. Node has none of its own. */
class MadeUpElement extends EventTarget {
  constructor(private readonly kind: string) {
    super();
  }
  closest(selector: string): MadeUpElement | null {
    return selector.split(/, | /).includes(this.kind) ? this : null;
  }
}

beforeEach(() => {
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("Element", MadeUpElement);
});

/** Presses a key, and returns whether the browser may still do something with it. */
function press(key: string, more: object = {}, on?: string): boolean {
  const event = Object.assign(new Event("keydown", { cancelable: true }), { key, ...more });
  if (on !== undefined) {
    Object.defineProperty(event, "target", { value: new MadeUpElement(on) });
  }
  return window.dispatchEvent(event);
}

const KEY_OF = { forward: "PageDown", back: "PageUp" } as const;

const createBench = (): KeysBench => ({
  body: createWebKeys(),
  press: (way) => {
    press(KEY_OF[way]);
    return Promise.resolve();
  },
  hold: (way) => {
    for (const repeat of [false, true, true]) press(KEY_OF[way], { repeat });
    return Promise.resolve();
  },
});

describe("the keys of a browser", () => {
  it.each(KEYS_KIT)("$promise", ({ run }) => run(createBench()));

  it.each([
    ["ArrowRight", {}, undefined, "forward"],
    ["ArrowLeft", {}, undefined, "back"],
    [" ", {}, undefined, "forward"],
    [" ", { shiftKey: true }, undefined, "back"],
    ["a", {}, undefined, undefined],
    ["ArrowLeft", { altKey: true }, undefined, undefined], // Back in the browser
    ["ArrowRight", {}, "input", undefined], // writing
    [" ", {}, "button", undefined], // pressing it
    ["ArrowRight", {}, "button", "forward"],
  ] as const)("%j with %j on %s turns %s", (key, more, on, way) => {
    const heard = vi.fn();
    const stop = createWebKeys().listen(heard);
    const isLeftToBrowser = press(key, more, on);
    stop();
    expect(heard.mock.calls).toEqual(way === undefined ? [] : [[way]]);
    expect(isLeftToBrowser).toBe(way === undefined);
  });
});
