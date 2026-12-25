// The page's side of copying: it starts the worker, reads the file for it a piece at a time and waits for the outcome.
import type { BookFile, Result } from "@app/core/contracts";
import { attemptAll } from "./keep-file.ts";
import {
  type CopyOrder,
  type Piece,
  type PieceOrder,
  sendable,
  type WorkerMessage,
} from "./messages.ts";
import type { StoredFile } from "./port.ts";

/**
 * Returns a function that copies files in a worker, or only takes their fingerprints there. The worker starts with the first file and stays for the next ones; one
 * that breaks off is replaced at the next file.
 */
export function createWorkerCopy(
  startWorker: () => Worker,
): (source: BookFile, isOnlyMeasured?: boolean) => Promise<Result<StoredFile>> {
  let current: Worker | undefined;
  const copy = (source: BookFile, isOnlyMeasured: boolean): Promise<Result<StoredFile>> => {
    const worker = (current ??= startWorker());
    return new Promise((resolve, reject) => {
      const { port1: line, port2 } = new MessageChannel();
      const stopHearing = new AbortController();
      const end = (): void => {
        stopHearing.abort();
        line.close();
      };
      line.onmessage = ({ data }: MessageEvent<WorkerMessage>) => {
        if (!("outcome" in data)) {
          void sendPiece(line, source, data);
          return;
        }
        end();
        resolve(data.outcome);
      };
      const onError = (event: ErrorEvent): void => {
        event.preventDefault(); // because it is handled here: the failure has its words
        end();
        // Other copies of the same worker hear it too, and only the first may drop it: a later one would drop the new one.
        if (current === worker) current = undefined;
        worker.terminate();
        reject(new Error(describeBreak(event.message)));
      };
      worker.addEventListener("error", onError, { signal: stopHearing.signal });
      worker.postMessage({ size: source.size, isOnlyMeasured, line: port2 } satisfies CopyOrder, [
        port2,
      ]);
    });
  };
  return (source, isOnlyMeasured = false) => attemptAll(() => copy(source, isOnlyMeasured));
}

/** Reads what the worker asks for and sends it. */
async function sendPiece(
  line: MessagePort,
  source: BookFile,
  { from, to }: PieceOrder,
): Promise<void> {
  const piece: Piece = await attemptAll(async () => {
    const read = await source.read(from, to);
    // A copy, which then changes hands: what a source hands out may be a window into memory that it still needs. It is made
    // in here, because it fails when that memory is gone already, and the worker waits for an answer in any case.
    return read.ok ? { ok: true, value: read.value.slice() } : read;
  });
  if (!piece.ok) {
    line.postMessage(sendable(piece) satisfies Piece);
    return;
  }
  line.postMessage(piece, [piece.value.buffer]);
}

/** The browser gives no reason when the script itself did not load. */
function describeBreak(message: string | undefined): string {
  const reason = message === undefined || message === "" ? "its script did not load" : message;
  return (
    `The worker that copies files broke off: ${reason}. Try again; if it stays so, look for its script in the network ` +
    "panel and for a refusal by the security policy in the console."
  );
}
