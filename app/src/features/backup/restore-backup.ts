// A backup on its way back: what is in it, and then all of it onto this device.
import type { BookFile, ModuleContext, Result } from "@app/core/contracts";
import { BOOK, FILE } from "@app/core/library";
import { SAVED_WORD } from "@app/core/lookup";
import { NOTE } from "@app/core/notes";
import { SESSION } from "@app/core/sessions";
import type { OpenedBackup } from "@app/engines/backup";
import { type BroughtIn, carrierPort } from "@app/platform/storage";
import { keepWithFiles } from "../../shell/import/index.ts";
import { CARRIED_KINDS } from "./carried-kinds.ts";
import { loadEngine } from "./load-engine.ts";

/** What the reader sees of a backup before anything is changed. */
export interface BackupSummary {
  /** Milliseconds since 1970. */
  readonly madeAt: number;
  /** The books on its shelf. */
  readonly books: number;
  /** Of how many of them the file is in the backup. */
  readonly booksWithFile: number;
  readonly hours: number;
  readonly notes: number;
  readonly words: number;
}

/** A backup that was opened, and what is in it. */
export interface GivenBackup {
  readonly summary: BackupSummary;
  readonly opened: OpenedBackup;
}

const SECONDS_PER_HOUR = 3600;

/** Opens the file that the reader has given. Nothing on the device changes. */
export async function openGiven(file: BookFile): Promise<Result<GivenBackup>> {
  const engine = await loadEngine();
  if (!engine.ok) return engine;
  const opened = await engine.value.openBackup(file);
  if (!opened.ok) return opened;
  return { ok: true, value: { opened: opened.value, summary: summarise(opened.value) } };
}

type AnyFields = Readonly<Partial<Record<string, unknown>>>;

/** Counts without a promise: these records can be older or newer than the app, and only the storage judges them. */
function summarise({ about, records, files }: OpenedBackup): BackupSummary {
  const fieldsOf = ({ name }: { readonly name: string }): readonly AnyFields[] =>
    (records.get(name) ?? []).filter(
      (one): one is AnyFields => typeof one === "object" && one !== null,
    );
  const seconds = fieldsOf(SESSION).map(({ activeSeconds }) => Number(activeSeconds) || 0);
  const onShelf = fieldsOf(BOOK).filter(({ isOnShelf }) => isOnShelf === true);
  return {
    madeAt: about.madeAt,
    books: onShelf.length,
    booksWithFile: fieldsOf(FILE).filter(({ id }) => files.has(String(id))).length,
    hours: Math.floor(seconds.reduce((sum, one) => sum + one, 0) / SECONDS_PER_HOUR),
    notes: fieldsOf(NOTE).length,
    words: fieldsOf(SAVED_WORD).length,
  };
}

/**
 * Brings everything onto the device: the files first, and then all records in one step. When it fails, everything is as it was.
 *
 * The running app has read much of what changes here, so it has to begin anew afterwards: {@link beginAnew}.
 *
 * @param onProgress - Hears a part of the whole, from 0 to 1.
 */
export function restore(
  context: ModuleContext,
  { opened: { records, files } }: GivenBackup,
  onProgress: (part: number) => void,
): Promise<Result<BroughtIn>> {
  return keepWithFiles(context.contextOf("shell.import"), {
    files,
    onProgress: (done, all) => {
      onProgress(done / Math.max(all, 1));
    },
    write: (there) =>
      context
        .bodyOf(carrierPort)
        .bringIn(
          CARRIED_KINDS.map(({ kind, bring }) => bring(records.get(kind.name) ?? [], there)),
        ),
  });
}

/** Starts the app again with its first screen. Without the part behind the "#" the browser loads the page and does not only move on it. */
export function beginAnew(): void {
  location.replace(location.pathname + location.search);
}
