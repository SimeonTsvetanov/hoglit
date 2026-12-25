// A file that stays where it lies. The page reads the parts it needs from an address of its own, behind which the app opens the
// file of the device.
import type { BookFile, Bytes, FilePlace, Result } from "@app/core/contracts";

/** Reads from a place without looking whether the file is still there: a part that is not answers `FILE_NOT_READ`. */
export function readFrom(place: FilePlace): BookFile {
  const { address, size } = place;
  return { size, place, read: (from, to) => readPart(address, from, Math.min(to, size)) };
}

/** Opens the file at a place. The value is `undefined` when it is gone, or when another one lies there now. */
export async function openPlace(place: FilePlace): Promise<BookFile | undefined> {
  try {
    const answer = await askFor(place.address, 0, 1);
    // Nobody wants the byte itself: what counts is the whole size, which stands behind the part, "bytes 0-0/5120".
    await answer.body?.cancel();
    const size = Number(answer.headers.get("content-range")?.split("/")[1]);
    return answer.ok && size === place.size ? readFrom(place) : undefined;
  } catch {
    return undefined; // the folder was taken away from the app, or the card was pulled out
  }
}

const askFor = (address: string, from: number, to: number): Promise<Response> =>
  fetch(address, { headers: { range: `bytes=${String(from)}-${String(to - 1)}` } });

async function readPart(address: string, from: number, to: number): Promise<Result<Bytes>> {
  if (to <= from) return { ok: true, value: new Uint8Array() };
  try {
    const answer = await askFor(address, from, to);
    // Anything else is no part: with 200 the whole file comes, from its beginning.
    const bytes = await takeFirst(answer.status === 206 ? answer.body : null, to - from);
    if (bytes.length === to - from) return { ok: true, value: bytes };
    const cause = `${String(bytes.length)} bytes came for ${String(to - from)}, with the status ${String(answer.status)}.`;
    return { ok: false, error: { code: "FILE_NOT_READ", cause } };
  } catch (cause: unknown) {
    return { ok: false, error: { code: "FILE_NOT_READ", cause } };
  }
}

/**
 * Takes this many bytes and lets go of the rest. The web view of Android begins where it was asked to, and then goes on to the
 * end of the file (seen on Android 16, 2026-12-25), so that a book of 500 MB would come whole for every page.
 */
async function takeFirst(body: Response["body"], length: number): Promise<Bytes> {
  const taken = new Uint8Array(length);
  let filled = 0;
  const reader = body?.getReader();
  while (reader !== undefined && filled < length) {
    const { done, value } = await reader.read();
    if (done) break;
    const fitting = value.subarray(0, length - filled);
    taken.set(fitting, filled);
    filled += fitting.length;
  }
  await reader?.cancel();
  return taken.subarray(0, filled);
}
