// The files in a RAR or a 7z: a worker holds the whole archive in its memory and gives one file at a time.
import type { BookFile, Bytes, Result } from "@app/core/contracts";
import { failTooLarge, openLine, type WorkerLine } from "@app/engines/books";
import { PACKED_BYTES } from "../limits.ts";
import type { PageFiles } from "../page-files.ts";
import type { UnpackAnswer, UnpackOrder } from "./messages.ts";

/** So much of the archive goes to the worker at once. */
const PIECE = 8 * 1024 * 1024;

/** Written out in one piece, because Vite looks for these words to find the worker and build it. */
const startUnpackWorker = (): Worker =>
  new Worker(new URL("./unpack-worker.ts", import.meta.url), { type: "module" });

/** Opens the archive. Whoever gets its files closes them, and the memory of the worker is free again. */
export async function openPacked(file: BookFile): Promise<Result<PageFiles>> {
  if (file.size > PACKED_BYTES) return failTooLarge(`The file has ${String(file.size)} bytes.`);
  const line = openLine<UnpackOrder, UnpackAnswer>(startUnpackWorker());
  const listed = (await handOver(file, line)) ?? (await line.ask({ kind: "list" }));
  if (!listed.ok) {
    line.close();
    return listed;
  }
  const read = async (path: string): Promise<Result<Bytes>> => {
    const answer = await line.ask({ kind: "read", path });
    if (!answer.ok) return answer;
    return { ok: true, value: answer.value.bytes ?? new Uint8Array() };
  };
  return { ok: true, value: { paths: listed.value.paths ?? [], read, close: line.close } };
}

/** Gives the worker the archive, piece by piece. Returns only what went wrong. */
async function handOver(
  file: BookFile,
  line: WorkerLine<UnpackOrder, UnpackAnswer>,
): Promise<Result<never> | undefined> {
  const begun = await line.ask({ kind: "begin", size: file.size });
  if (!begun.ok) return begun;
  for (let at = 0; at < file.size; at += PIECE) {
    const bytes = await file.read(at, Math.min(at + PIECE, file.size));
    if (!bytes.ok) return bytes;
    const taken = await line.ask({ kind: "piece", at, bytes: bytes.value });
    if (!taken.ok) return taken;
  }
  return undefined;
}
