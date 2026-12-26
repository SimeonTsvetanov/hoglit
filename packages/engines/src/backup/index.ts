// The door of engine.backup, imported as "@app/engines/backup". What others may use is named here, one by one.
import type * as file from "./backup-file.ts";
export { engineBackup } from "./module.ts";
export type {
  AboutBackup,
  BackupContent,
  CopiedRecords,
  Followed,
  OpenedBackup,
  PackedBackup,
} from "./backup-file.ts";

/** Loads `packBackup` and `openBackup`: hardly anybody needs them on most days, and the first screen comes without them. */
export const loadBackups = (): Promise<typeof file> => import("./backup-file.ts");
