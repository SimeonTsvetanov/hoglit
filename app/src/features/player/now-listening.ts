// The one recording that is open. There is never a second one, or two voices would speak at once.
import { createSubscribers, type ModuleContext, type Result } from "@app/core/contracts";
import { useSyncExternalStore } from "react";
import { Listening, type ListeningView } from "./listening.ts";
import { openRecording } from "./open-recording.ts";

const subscribers = createSubscribers((cause) => {
  console.error("A function given to subscribe of the open recording failed. Repair it:", cause);
});
let open: Listening | undefined;
/** Counts the calls, because a recording that was opened late may not take the place of a later one. */
let calls = 0;

function setOpen(next: Listening | undefined): void {
  open?.close();
  open = next;
  subscribers.callAll();
}

/** Opens the recording of a book, unless it is open. What was open before is closed. */
export async function startListening(
  context: ModuleContext,
  bookId: string,
): Promise<Result<void>> {
  calls += 1;
  const call = calls;
  if (open?.opened.edition.id === bookId) return { ok: true, value: undefined };
  setOpen(undefined);
  const opened = await openRecording(context, bookId);
  if (!opened.ok) return opened;
  if (call === calls) setOpen(new Listening(context, opened.value));
  return { ok: true, value: undefined };
}

/** Closes the recording that is open, also one that is still on its way. */
export function stopListening(): void {
  calls += 1;
  if (open !== undefined) setOpen(undefined);
}

/** Closes the recording of a book that has left the shelf: no sound goes on without its book. */
export function silenceBook({ bookId }: { readonly bookId: string }): void {
  if (open?.opened.edition.bookId === bookId) stopListening();
}

/** Returns the open recording, and draws the component again when another one is opened. */
export function useOpenRecording(): Listening | undefined {
  return useSyncExternalStore(subscribers.add, () => open);
}

/** Returns what a recording does now, and draws the component again with each change: a few times a second while it plays. */
export function useListeningView({ subscribe, current }: Listening): ListeningView {
  return useSyncExternalStore(subscribe, current);
}
