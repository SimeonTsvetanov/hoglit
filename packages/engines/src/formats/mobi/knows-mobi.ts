// Tells a MOBI by its first bytes.
import { type Bytes, charactersOf } from "@app/core/contracts";

/** Where the database of a Palm says what it holds, and what it says for a book of this kind. */
const PLACE = 60;
const MARK = "BOOKMOBI";

/** Says whether a file is a MOBI, whatever its name ends in: .mobi, .prc, .azw or .azw3. */
export function knowsMobi(firstBytes: Bytes): boolean {
  return charactersOf(firstBytes.subarray(0, PLACE + MARK.length)).endsWith(MARK);
}
