// Brings the part of the app that writes and reads the backup file.
import type { Result } from "@app/core/contracts";
import { loadBackups } from "@app/engines/backup";

type Engine = Awaited<ReturnType<typeof loadBackups>>;

/** Loads it, or says that it did not come. */
export const loadEngine = (): Promise<Result<Engine>> =>
  loadBackups().then(
    (value) => ({ ok: true, value }),
    (cause: unknown) => ({ ok: false, error: { code: "PART_NOT_SHOWN", cause } }),
  );
