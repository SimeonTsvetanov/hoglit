// Tells a CHM by its first bytes.
import { type Bytes, charactersOf } from "@app/core/contracts";

/** Says whether a file is a CHM. Behind its mark stands the number of its version, 2 or 3. */
export function knowsChm(firstBytes: Bytes): boolean {
  // eslint-disable-next-line no-control-regex -- because the number of the version is one byte
  return /^ITSF[\x02\x03]\0\0\0/.test(charactersOf(firstBytes));
}
