// Tells a PDF by its first bytes. It stands in the manifest, so every reader loads it with the first screen.
import { type Bytes, charactersOf } from "@app/core/contracts";

/** So far from the beginning every program for PDFs looks for the mark: some printers write lines of their own before it. */
const FARTHEST = 1024;

/** Says whether a file is a PDF, whatever its name. */
export function knowsPdf(firstBytes: Bytes): boolean {
  return /(?:^|[\r\n]|\xEF\xBB\xBF)%PDF-\d/.test(charactersOf(firstBytes).slice(0, FARTHEST));
}
