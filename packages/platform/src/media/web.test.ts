// The web body keeps the promises of the kit, on a media session that is made up: no test browser lets a test look at its own.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MediaBench, ShownMedia } from "./test/kit.ts";
import { MEDIA_KIT } from "./test/kit.ts";
import { createWebMedia } from "./web.ts";

/** A media session that keeps what it is told. It does not know `seekto`'s neighbour `stop`, as older browsers do not. */
function createMadeUpSession() {
  const handlers = new Map<string, MediaSessionActionHandler>();
  let place: MediaPositionState | undefined;
  const session: MediaSession = {
    metadata: null,
    playbackState: "none",
    setActionHandler: (action, handler) => {
      if (handler === null) handlers.delete(action);
      else handlers.set(action, handler);
    },
    setPositionState: (state) => {
      place = state;
    },
    setCameraActive: () => Promise.resolve(),
    setMicrophoneActive: () => Promise.resolve(),
  };
  return { session, handlers, place: () => place };
}

const BUTTONS = {
  play: "play",
  pause: "pause",
  goBack: "seekbackward",
  goForward: "seekforward",
  previousChapter: "previoustrack",
  nextChapter: "nexttrack",
} as const;

function createBench(): MediaBench {
  const { session, handlers, place } = createMadeUpSession();
  const press = (action: MediaSessionAction, details: Partial<MediaSessionActionDetails>): void => {
    handlers.get(action)?.({ action, ...details });
  };
  return {
    body: createWebMedia(session),
    shown: (): ShownMedia | undefined =>
      session.metadata === null
        ? undefined
        : {
            title: session.metadata.title,
            author: session.metadata.artist,
            isPlaying: session.playbackState === "playing",
            position: place()?.position ?? 0,
          },
    press: (button) => {
      press(BUTTONS[button], {});
    },
    moveTo: (seekTime) => {
      press("seekto", { seekTime });
    },
  };
}

beforeEach(() => {
  vi.stubGlobal(
    "MediaMetadata",
    vi.fn(function (this: object, said: MediaMetadataInit) {
      Object.assign(this, said);
    }),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the web body", () => {
  it.each(MEDIA_KIT)("$promise", ({ run }) => run(createBench()));

  it("works without a media session, and without one of its buttons", () => {
    const commands = { goTo: vi.fn(), play: vi.fn(), pause: vi.fn(), goBack: vi.fn() };
    const all = { ...commands, goForward: vi.fn(), previousChapter: vi.fn(), nextChapter: vi.fn() };
    const { session } = createMadeUpSession();
    const poor = Object.assign(session, {
      setActionHandler: () => {
        throw new TypeError("no such action");
      },
    });
    for (const browser of [undefined, poor]) {
      expect(() => {
        createWebMedia(browser).begin(all).end();
      }).not.toThrow();
    }
  });
});
