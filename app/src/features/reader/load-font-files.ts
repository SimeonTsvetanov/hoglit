// Brings the part of the app that adds and removes fonts. It is kept on a device from its first use on.
import type { Result } from "@app/core/contracts";
import type * as FontFiles from "./font-files/add-fonts.ts";

const load = (): Promise<typeof FontFiles> => import("./font-files/add-fonts.ts");

/** Loads it, or says that it did not come. */
export const loadFontFiles = (): Promise<Result<typeof FontFiles>> =>
  load().then(
    (value) => ({ ok: true, value }),
    (cause: unknown) => ({ ok: false, error: { code: "FONT_READER_NOT_LOADED", cause } }),
  );
