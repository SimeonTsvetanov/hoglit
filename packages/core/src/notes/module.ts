// The manifest of this module.
import { defineModule } from "../contracts/index.ts";

/** Describes `core.notes`. */
export const coreNotes = defineModule({
  id: "core.notes",
  wave: 3,
  what: "Bookmarks, highlights and notes: their record, their order, and the file that they go out in",
  needs: ["core.contracts", "core.locator"],
});
