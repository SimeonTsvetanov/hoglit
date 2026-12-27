// A file that can no longer be read once the reader has stopped the import. Everything that brings a book in reads its file: the
// engine that opens it, the count of its text, and the copy or the fingerprint. So all of them end with the next part.
import type { Result } from "@app/core/contracts";
import type { GivenFile } from "@app/platform/files";

/**
 * Returns the same file, which answers every question with a failure from the moment the signal ends the import, also one
 * that waits for its part already.
 *
 * @example
 * await importFile(context, { ...noted, file: stopReading(noted.file, stop.signal) });
 */
export function stopReading(file: GivenFile, signal: AbortSignal | undefined): GivenFile {
  if (signal === undefined) return file;
  const stopped: Result<never> = {
    ok: false,
    error: { code: "FILE_NOT_READ", cause: "The reader has stopped the import." },
  };
  const whenStopped = new Promise<Result<never>>((resolve) => {
    const tell = (): void => {
      resolve(stopped);
    };
    if (signal.aborted) tell();
    else signal.addEventListener("abort", tell, { once: true });
  });
  return {
    ...file,
    read: (from, to) =>
      signal.aborted ? Promise.resolve(stopped) : Promise.race([file.read(from, to), whenStopped]),
  };
}
