// The body for a browser: the Media Session API. The sound itself is an `<audio>` of `engine.player`; the browser shows this
// beside it for as long as that plays or is paused.
import type { MediaCommands, MediaDisplay, MediaPort, MediaState, MediaTitle } from "./port.ts";

/** Which button of the browser is which command. */
function actionsOf(
  commands: MediaCommands,
): ReadonlyMap<MediaSessionAction, MediaSessionActionHandler> {
  return new Map<MediaSessionAction, MediaSessionActionHandler>([
    ["play", commands.play],
    ["pause", commands.pause],
    ["seekbackward", commands.goBack],
    ["seekforward", commands.goForward],
    ["previoustrack", commands.previousChapter],
    ["nexttrack", commands.nextChapter],
    [
      "seekto",
      ({ seekTime }) => {
        if (seekTime !== undefined) commands.goTo(seekTime);
      },
    ],
  ]);
}

/** Sets a button, or takes it back. A browser that does not know one throws, and does without it. */
function setAction(
  session: MediaSession,
  action: MediaSessionAction,
  handler: MediaSessionActionHandler | null,
): void {
  try {
    session.setActionHandler(action, handler);
  } catch {
    // because the other buttons work without it
  }
}

/** Shows on this media session until it ends. */
function beginOn(session: MediaSession, commands: MediaCommands): MediaDisplay {
  const actions = actionsOf(commands);
  let coverAddress: string | undefined;
  let isEnded = false;
  for (const [action, handler] of actions) setAction(session, action, handler);

  function show({ title, author, book, cover }: MediaTitle): void {
    if (isEnded) return;
    const before = coverAddress;
    coverAddress = cover && URL.createObjectURL(cover);
    const artwork =
      coverAddress === undefined ? [] : [{ src: coverAddress, type: cover?.type ?? "" }];
    session.metadata = new MediaMetadata({ title, artist: author, album: book, artwork });
    if (before !== undefined) URL.revokeObjectURL(before);
  }

  function tell({ isPlaying, seconds, position, speed }: MediaState): void {
    if (isEnded) return;
    session.playbackState = isPlaying ? "playing" : "paused";
    // The browser counts on by itself, and refuses a place behind the end.
    session.setPositionState({
      duration: seconds,
      position: Math.min(Math.max(0, position), seconds),
      playbackRate: speed,
    });
  }

  function end(): void {
    if (isEnded) return;
    isEnded = true;
    for (const action of actions.keys()) setAction(session, action, null);
    session.metadata = null;
    session.playbackState = "none";
    session.setPositionState();
    if (coverAddress !== undefined) URL.revokeObjectURL(coverAddress);
  }

  return { show, tell, end };
}

const SHOWS_NOTHING: MediaDisplay = {
  show: () => undefined,
  tell: () => undefined,
  end: () => undefined,
};

/**
 * Creates the web body.
 *
 * @param session - That of the browser. A browser without one shows nothing, and the sound plays all the same.
 */
export function createWebMedia(
  session: MediaSession | undefined = "mediaSession" in navigator
    ? navigator.mediaSession
    : undefined,
): MediaPort {
  let last = SHOWS_NOTHING;
  return {
    begin: (commands) => {
      last.end();
      last = session === undefined ? SHOWS_NOTHING : beginOn(session, commands);
      return last;
    },
  };
}
