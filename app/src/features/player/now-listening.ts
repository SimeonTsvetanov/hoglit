// The recording that this module has opened. That it is open, and that there is only one, `openSound` of engine.player keeps:
// the sound goes on when the screen is closed, and the bar at the lower edge shows it then.
import type { ModuleContext, Result } from "@app/core/contracts";
import { openSound } from "@app/engines/player";
import { useSyncExternalStore } from "react";
import { showBar } from "../../shell/layers/index.ts";
import { leadInRecording } from "../../shell/reading/index.ts";
import { Listening, type ListeningView } from "./listening.ts";
import { openRecording } from "./open-recording.ts";

/** Counts the calls, because a recording that was opened late may not take the place of a later one. */
let calls = 0;

/** The shell has a place for the bar as long as a recording is open, whoever closes it. */
openSound.subscribe(() => {
  showBar(openSound.current() !== undefined);
});

const current = (): Listening | undefined => {
  const open = openSound.current();
  return open instanceof Listening ? open : undefined;
};

/** A bookmark leads to its second at once when its recording is open. */
leadInRecording((bookId, seconds) => {
  const listening = current();
  if (listening?.about.bookId !== bookId) return false;
  listening.goTo(seconds);
  return true;
});

/** Opens the recording of a book, unless it is open. What was open before is closed. */
export async function startListening(
  context: ModuleContext,
  bookId: string,
): Promise<Result<void>> {
  calls += 1;
  const call = calls;
  if (current()?.opened.edition.id === bookId) return { ok: true, value: undefined };
  openSound.replace();
  const opened = await openRecording(context, bookId);
  if (!opened.ok) return opened;
  if (call === calls) openSound.replace(new Listening(context, opened.value));
  return { ok: true, value: undefined };
}

/**
 * The screen is gone. The sound goes on, or waits in the bar. One that was never heard is closed, also when it is still on its
 * way, and so is every one in an app without the bar, where nobody could stop it.
 */
export function leaveListening(hasBar: boolean): void {
  calls += 1;
  if (!hasBar || current()?.wasHeard !== true) openSound.replace();
  else current()?.keepNow(); // the shelf comes into sight, and says where the listener is
}

/** Returns the recording of this book when it is the one that is open. */
export const findOpenRecording = (bookId: string): Listening | undefined =>
  current()?.opened.edition.id === bookId ? current() : undefined;

/** Closes the recording of a book that has left the shelf: no sound goes on without its book. */
export function silenceBook({ bookId }: { readonly bookId: string }): void {
  if (openSound.current()?.about.bookId === bookId) openSound.replace();
}

/** Returns the open recording, and draws the component again when another one is opened. */
export function useOpenRecording(): Listening | undefined {
  return useSyncExternalStore(openSound.subscribe, current);
}

/** Returns what a recording does now, and draws the component again with each change: a few times a second while it plays. */
export function useListeningView({ subscribe, current }: Listening): ListeningView {
  return useSyncExternalStore(subscribe, current);
}
