// Plays one piece of sound after another, with one `<audio>`: only such an element is sure to go on while the screen is off.

/** What is told of a clip. */
export interface ClipHears {
  readonly began: () => void;
  readonly ended: () => void;
  readonly failed: (cause: unknown) => void;
  /** The device paused it: a call, another app that plays, a headset that was pulled out. */
  readonly interrupted: () => void;
}

/** One place for sound. */
export interface ClipPlayer {
  /** Plays a clip in the place of the one before. The pitch stays, whatever the speed. */
  readonly play: (clip: Blob, speed: number, hears: ClipHears) => void;
  /** Is silent at once, and tells nothing more. */
  readonly hush: () => void;
}

/** Creates one, for as long as somebody reads. */
export function createClipPlayer(sound: HTMLAudioElement = new Audio()): ClipPlayer {
  let hearing = new AbortController();
  let address: string | undefined;
  sound.preservesPitch = true;

  function hush(): void {
    hearing.abort(); // first, because `pause` tells of itself
    sound.pause();
    sound.removeAttribute("src");
    if (address !== undefined) URL.revokeObjectURL(address);
    address = undefined;
  }

  function play(clip: Blob, speed: number, hears: ClipHears): void {
    hush();
    hearing = new AbortController();
    const { signal } = hearing;
    sound.addEventListener("playing", hears.began, { signal, once: true });
    sound.addEventListener("ended", hears.ended, { signal });
    sound.addEventListener(
      "error",
      () => {
        hears.failed(sound.error?.message);
      },
      { signal },
    );
    sound.addEventListener(
      "pause",
      () => {
        if (!sound.ended) hears.interrupted();
      },
      { signal },
    );
    address = URL.createObjectURL(clip);
    sound.src = address;
    sound.defaultPlaybackRate = speed; // a new source begins with this one
    sound.playbackRate = speed;
    sound.play().catch((cause: unknown) => {
      if (!signal.aborted) hears.failed(cause);
    });
  }

  return { play, hush };
}
