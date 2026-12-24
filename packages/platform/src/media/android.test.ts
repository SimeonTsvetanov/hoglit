// The Android body keeps the promises of the kit, on a bridge that is made up. Whether the phone shows it is seen on one:
// tests/e2e/android.
import { describe, expect, it, vi } from "vitest";
import { createAndroidMedia, type MediaBridge } from "./android.ts";
import type { MediaCommands, MediaState, MediaTitle } from "./port.ts";
import { MEDIA_KIT, type MediaBench } from "./test/kit.ts";

/** The other side of the bridge, as SoundService.kt keeps it. */
function createMadeUpPhone() {
  let answer: Parameters<MediaBridge["nativeCallback"]>[3] | undefined;
  let title: MediaTitle | undefined;
  let state: MediaState | undefined;
  const calls: [string, object][] = [];
  const bridge: MediaBridge = {
    nativeCallback: (_plugin, _method, _options, toAnswer) => {
      answer = toAnswer;
      title = undefined;
    },
    nativePromise: (_plugin, method, options) => {
      calls.push([method, options]);
      if (method === "show") title = options as MediaTitle;
      if (method === "tell") state = options as MediaState;
      if (method === "end") title = undefined;
      return Promise.resolve();
    },
  };
  const press = (command: keyof MediaCommands, seconds?: number): void => {
    answer?.({ command, ...(seconds !== undefined && { seconds }) });
  };
  return { bridge, calls, press, title: () => title, state: () => state };
}

function createBench(): MediaBench {
  const { bridge, press, title, state } = createMadeUpPhone();
  return {
    body: createAndroidMedia(bridge),
    shown: () => {
      const words = title();
      return (
        words && {
          title: words.title,
          author: words.author,
          isPlaying: state()?.isPlaying ?? false,
          position: state()?.position ?? 0,
        }
      );
    },
    press,
    moveTo: (seconds) => {
      press("goTo", seconds);
    },
  };
}

const COMMANDS: MediaCommands = {
  play: vi.fn(),
  pause: vi.fn(),
  goBack: vi.fn(),
  goForward: vi.fn(),
  previousChapter: vi.fn(),
  nextChapter: vi.fn(),
  goTo: vi.fn(),
};

describe("the Android body", () => {
  it.each(MEDIA_KIT)("$promise", ({ run }) => run(createBench()));

  it("shows the words at once and the cover when it is read, but not that of an earlier title", async () => {
    vi.stubGlobal("FileReader", MadeUpReader);
    const { bridge, calls } = createMadeUpPhone();
    const display = createAndroidMedia(bridge).begin(COMMANDS);
    const words = { title: "One", author: "", book: "" };
    display.show({ ...words, cover: new Blob(["old"]) });
    display.show({ ...words, title: "Two", cover: new Blob(["new"]) });
    await vi.waitFor(() => {
      expect(calls).toHaveLength(3);
    });
    expect(calls.map(([, options]) => options)).toEqual([
      words,
      { ...words, title: "Two" },
      { ...words, title: "Two", cover: btoa("new") },
    ]);
  });

  it("lets the book play on when the phone refuses", async () => {
    const warn = vi.spyOn(console, "warn").mockReturnValue();
    const bridge: MediaBridge = {
      nativeCallback: (_plugin, _method, _options, answer) => {
        answer(null);
      },
      nativePromise: () => Promise.reject(new Error("no such plugin")),
    };
    createAndroidMedia(bridge).begin(COMMANDS).end();
    await vi.waitFor(() => {
      expect(warn).toHaveBeenCalledOnce();
    });
  });
});

/** Node has no `FileReader`. */
class MadeUpReader extends EventTarget {
  result = "";
  readAsDataURL(picture: Blob): void {
    void picture.text().then((text) => {
      this.result = `data:;base64,${btoa(text)}`;
      this.dispatchEvent(new Event("loadend"));
    });
  }
}
