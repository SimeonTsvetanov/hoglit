// The body for the Android app: a service of ours, android/app/src/main/java/com/hoglit/app/sound. The web view of Android has no
// Media Session, and without such a service Android would stop the app soon after the screen went off.
import type { MediaCommands, MediaDisplay, MediaPort, MediaState, MediaTitle } from "./port.ts";

/** How a page calls Kotlin: what Capacitor puts into it, as far as it is used here. */
export interface MediaBridge {
  /** One call, one answer. */
  readonly nativePromise: (plugin: string, method: string, options: object) => Promise<unknown>;
  /** One call that is answered again and again, or with `null` when it failed. */
  readonly nativeCallback: (
    plugin: string,
    method: string,
    options: object,
    answer: (pressed: PressedButton | null) => void,
  ) => void;
}

/** What comes when a button is pressed. */
interface PressedButton {
  readonly command: keyof MediaCommands;
  /** With `goTo` only. */
  readonly seconds?: number;
}

const PLUGIN = "Media";

/** Returns the bytes as text, because only text gets over the bridge. */
async function writeAsText(picture: Blob): Promise<string> {
  const { promise, resolve } = Promise.withResolvers<string>();
  const reader = new FileReader();
  reader.addEventListener("loadend", () => {
    const address = typeof reader.result === "string" ? reader.result : "";
    resolve(address.slice(address.indexOf(",") + 1));
  });
  reader.readAsDataURL(picture);
  return promise;
}

/** Shows through this bridge until it ends. */
function beginOn(bridge: MediaBridge, commands: MediaCommands): MediaDisplay {
  let isEnded = false;
  let newest: MediaTitle | undefined;

  const call = (method: string, options: object = {}): void => {
    bridge.nativePromise(PLUGIN, method, options).catch((cause: unknown) => {
      console.warn("The phone does not show what plays:", cause); // because the sound plays all the same
    });
  };

  bridge.nativeCallback(PLUGIN, "begin", {}, (pressed) => {
    if (isEnded || pressed === null) return;
    if (pressed.command === "goTo") commands.goTo(pressed.seconds ?? 0);
    else commands[pressed.command]();
  });

  function show(title: MediaTitle): void {
    if (isEnded) return;
    newest = title;
    const { cover, ...words } = title;
    call("show", words);
    if (cover === undefined) return;
    void writeAsText(cover).then((text) => {
      if (!isEnded && newest === title) call("show", { ...words, cover: text });
    });
  }

  function tell({ isPlaying, seconds, position, speed }: MediaState): void {
    if (isEnded) return;
    call("tell", {
      isPlaying,
      seconds,
      position: Math.min(Math.max(0, position), seconds),
      speed,
    });
  }

  function end(): void {
    if (isEnded) return;
    isEnded = true;
    call("end");
  }

  return { show, tell, end };
}

/**
 * Creates the Android body.
 *
 * @param bridge - `window.Capacitor`, which is there before the first script of the page.
 */
export function createAndroidMedia(bridge: MediaBridge): MediaPort {
  let last: MediaDisplay | undefined;
  return {
    begin: (commands) => {
      last?.end();
      last = beginOn(bridge, commands);
      return last;
    },
  };
}
