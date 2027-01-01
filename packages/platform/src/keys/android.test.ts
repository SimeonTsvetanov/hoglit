import { describe, expect, it, vi } from "vitest";
import { createAndroidKeys, type KeysBridge } from "./android.ts";
import { KEYS_KIT, type KeysBench } from "./test/kit.ts";
import { createMadeUpKeys } from "./test/made-up-keys.ts";

/** A phone with two volume keys, as KeysPlugin.kt treats them: it tells of a key that is held once. */
function createMadeUpPhone() {
  let answer: Parameters<KeysBridge["nativeCallback"]>[3] | undefined;
  const bridge: KeysBridge = {
    nativeCallback: (_plugin, _method, _options, toAnswer) => {
      answer = toAnswer;
    },
    nativePromise: () => {
      answer = undefined;
      return Promise.resolve();
    },
  };
  const keyboard = createMadeUpKeys();
  const body = createAndroidKeys(bridge, keyboard.body);
  const press: KeysBench["press"] = (way) => {
    answer?.({ way });
    return Promise.resolve();
  };
  const { volume } = body;
  if (volume === undefined) throw new Error("The phone has no volume keys.");
  return {
    body: volume,
    press,
    hold: press,
    whole: body,
    keyboard,
    isTaken: () => answer !== undefined,
  };
}

describe("the volume keys of an Android phone", () => {
  it.each(KEYS_KIT)("$promise", ({ run }) => run(createMadeUpPhone()));

  it("belong to the pages only while somebody listens", () => {
    const { body, isTaken } = createMadeUpPhone();
    expect(isTaken()).toBe(false);
    const stops = [body.listen(vi.fn()), body.listen(vi.fn())];
    stops[0]?.();
    stops[0]?.(); // once more does nothing
    expect(isTaken()).toBe(true);
    stops[1]?.();
    expect(isTaken()).toBe(false);
  });

  it("stay with the phone while only a keyboard is listened to", async () => {
    const { whole, keyboard, isTaken } = createMadeUpPhone();
    const heard = vi.fn();
    const stop = whole.listen(heard);
    expect(isTaken()).toBe(false);
    await keyboard.press("forward");
    stop();
    await keyboard.press("forward");
    expect(heard).toHaveBeenCalledExactlyOnceWith("forward");
  });
});
