// Closes an open recording from the shelf, without bringing the player to who has none.

/**
 * Closes the recording of a book if it is open in this window. What cannot be loaded now has not been loaded before either, so nothing
 * is open then.
 */
export async function silenceRecording(bookId: string): Promise<void> {
  const loaded = await import("./close-recording.ts").catch(() => undefined);
  loaded?.closeRecording(bookId);
}
