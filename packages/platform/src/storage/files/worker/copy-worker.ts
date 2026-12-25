// The worker that copies files onto the device, started by ../copy-in-worker.ts. Two reasons to have one: only a worker may
// write piece by piece in every browser we support, and the fingerprint of a large file takes seconds.
import type { BookFile, Result } from "@app/core/contracts";
import { COPYING_LOCK } from "../browser-folders.ts";
import { attemptAll, keepFile, measureFile } from "../keep-file.ts";
import type { CopyOrder, Piece, PieceOrder, WorkerMessage } from "../messages.ts";
import { sendable } from "../messages.ts";
import type { StoredFile } from "../port.ts";
import { openWorkerFolder } from "./worker-folder.ts";

// The compiler knows this name as the global of any worker; ours belongs to one page.
declare const self: DedicatedWorkerGlobalScope;

self.onmessage = ({ data }: MessageEvent<CopyOrder>) => {
  void copy(data);
};

/** Copies one file and tells the page the outcome. It never rejects: a rejection in a worker reaches nobody. */
async function copy({ size, isOnlyMeasured, line }: CopyOrder): Promise<void> {
  const source: BookFile = { size, read: (from, to) => askForPiece(line, { from, to }) };
  const keep = (): Promise<Result<StoredFile>> =>
    // Held as long as the copy lasts, so that no window takes it for a leftover. The browser frees it with the worker.
    navigator.locks.request(COPYING_LOCK, { mode: "shared" }, async () =>
      keepFile(await openWorkerFolder(), source),
    );
  const outcome = await attemptAll(() => (isOnlyMeasured ? measureFile(source) : keep()));
  line.postMessage({ outcome: sendable(outcome) } satisfies WorkerMessage);
}

/** Waits for the next message of the page. There is only one answer on its way, because each piece is asked for alone. */
function askForPiece(line: MessagePort, order: PieceOrder): Promise<Piece> {
  return new Promise((resolve) => {
    line.onmessage = ({ data }: MessageEvent<Piece>) => {
      resolve(data);
    };
    line.postMessage(order satisfies WorkerMessage);
  });
}
