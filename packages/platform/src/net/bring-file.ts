// Brings a file with the `fetch` of the browser, and tells how far it is.
import type { Failure, Result } from "@app/core/contracts";
import { type NetTools, UNNAMED } from "./net-tools.ts";
import type { FileQuestion } from "./port.ts";

/** A server that has sent nothing for so long has gone. A recording of hours may take as long as it needs. */
const MAX_SILENCE_MS = 30_000;

const NOT_REACHED = "SERVER_NOT_REACHED";

/** Brings it. See `NetPort.bring`. */
export async function bringFile(
  { address, maxSize, onProgress, signal }: FileQuestion,
  { fetch: send, isOffline }: NetTools,
): Promise<Result<Blob | undefined>> {
  if (isOffline()) return { ok: false, error: { code: NOT_REACHED } };
  const silence = watchSilence();
  const ends = signal ? AbortSignal.any([signal, silence.signal]) : silence.signal;
  try {
    const response = await send(address, { ...UNNAMED, redirect: "follow", signal: ends });
    const { body, headers, status } = response;
    if (!response.ok || body === null) return { ok: false, error: refusalOf(status) };
    const told = Number(headers.get("Content-Length") ?? 0);
    const tooLarge = { ok: false, error: { code: "READER_FILE_TOO_LARGE" } } as const;
    if (told > maxSize) {
      await body.cancel();
      return tooLarge;
    }
    let loaded = 0;
    let isTooLarge = false;
    const counter = new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({
      transform(piece, line) {
        silence.isHeard();
        loaded += piece.length;
        isTooLarge = loaded > maxSize;
        if (isTooLarge) line.error(new Error("The file is longer than any that is right."));
        else line.enqueue(piece);
        // What a server packs for the way is longer here than it has said.
        onProgress?.(loaded, told >= loaded ? told : undefined);
      },
    });
    // The browser puts a large one on its disk, and not into the memory of the page.
    const file = await new Response(body.pipeThrough(counter))
      .blob()
      .catch((cause: unknown) => (isTooLarge ? undefined : Promise.reject(cause as Error)));
    return file ? { ok: true, value: file } : tooLarge;
  } catch (cause) {
    if (signal?.aborted) return { ok: true, value: undefined };
    return { ok: false, error: { code: NOT_REACHED, cause } };
  } finally {
    silence.end();
  }
}

function refusalOf(status: number): Failure {
  return { code: "SERVER_BUSY", cause: `The server answered ${String(status)}.` };
}

/** Ends by itself when nothing is heard for too long. */
function watchSilence() {
  const control = new AbortController();
  const begin = () =>
    setTimeout(() => {
      control.abort(new Error("Nothing came for too long."));
    }, MAX_SILENCE_MS);
  let timer = begin();
  return {
    signal: control.signal,
    isHeard: () => {
      clearTimeout(timer);
      timer = begin();
    },
    end: () => {
      clearTimeout(timer);
    },
  };
}
