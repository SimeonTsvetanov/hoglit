// Tells a DjVu by its first bytes.
import { type Bytes, charactersOf } from "@app/core/contracts";

/** Says whether a file is a DjVu: one page, or a book of them. */
export function knowsDjvu(firstBytes: Bytes): boolean {
  return /^AT&TFORM[^]{4}DJV[UM]/.test(charactersOf(firstBytes));
}
