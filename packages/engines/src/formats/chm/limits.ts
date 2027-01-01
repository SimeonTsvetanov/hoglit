// How much a CHM may hold: what every archive may. The reasons are those of docs/adr/003-where-the-files-of-books-lie.md, "The limits
// of a book".
import { ARCHIVE_LIMITS, type ArchiveLimits } from "@app/engines/books";

/** The limits of the app. They may grow later, but never shrink: a book that is on the shelf has to stay open. */
export const CHM_LIMITS: ArchiveLimits = ARCHIVE_LIMITS;
