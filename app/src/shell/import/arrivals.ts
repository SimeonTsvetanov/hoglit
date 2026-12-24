// The files that are on their way. An arrival is written before anything else and removed after everything else, so one that
// is found at a start names what a crash has interrupted (docs/adr/001-what-a-reader-keeps.md, `arrival`).
import type { ModuleContext, Result } from "@app/core/contracts";
import type { GivenFile } from "@app/platform/files";
import { storagePort } from "@app/platform/storage";
import { ARRIVAL, type Arrival } from "./records.ts";

/** A file that was handed over, with its arrival. */
export interface NotedFile {
  readonly file: GivenFile;
  readonly arrivalId: string;
  /** What its arrival says at the beginning. */
  readonly arrival: Arrival;
  /** Whether its arrival could be written. */
  readonly written: Result<void>;
}

/** Writes an arrival for each file, all before the first is read: a crash then hides no name, also of those that wait. */
export function noteArrivals(
  context: ModuleContext,
  files: readonly GivenFile[],
): Promise<readonly NotedFile[]> {
  return Promise.all(
    files.map(async (file, index) => {
      const arrivalId = crypto.randomUUID();
      const arrival = { name: file.name, bytes: file.size, number: index + 1, isRefused: false };
      const written = await context.bodyOf(storagePort).change(ARRIVAL, arrivalId, () => arrival);
      return { file, arrivalId, arrival, written };
    }),
  );
}

/** Notes that every byte of a file is kept, and under which fingerprint. */
export function noteFingerprint(
  context: ModuleContext,
  { arrivalId, arrival }: Pick<NotedFile, "arrivalId" | "arrival">,
  editionId: string,
): Promise<Result<void>> {
  return context.bodyOf(storagePort).change(ARRIVAL, arrivalId, () => ({ ...arrival, editionId }));
}

/**
 * Notes that a file was refused and that nothing of it is left. The arrival itself stays until the reader has the answers,
 * which come all together at the end of an import. Nobody has to know when this cannot be noted: a start that finds the
 * arrival without a fingerprint and without bytes names the file as well.
 */
export async function noteRefusal(
  context: ModuleContext,
  { arrivalId, arrival }: NotedFile,
): Promise<void> {
  await context
    .bodyOf(storagePort)
    .change(ARRIVAL, arrivalId, () => ({ ...arrival, isRefused: true }));
}

/** Removes arrivals. One that stays does no harm: the next start finds what there is to do for it. */
export async function removeArrivals(
  context: ModuleContext,
  arrivalIds: readonly string[],
): Promise<void> {
  const storage = context.bodyOf(storagePort);
  await Promise.all(arrivalIds.map((id) => storage.remove(ARRIVAL, id)));
}
