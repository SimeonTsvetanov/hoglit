// The files that are no mystery although no engine opens them, because the app never will (docs/DECISIONS.md, P10). Asked only after every
// engine has said no.
import {
  type BookFile,
  charactersOf,
  FIRST_BYTES,
  type Failure,
  type Result,
} from "@app/core/contracts";

/** A format that can be told by the beginning of a file. */
interface KnownFormat {
  /** What the reader is told. */
  readonly name: string;
  /** Tells whether a file is one. It gets the first {@link FIRST_BYTES}, each byte as the character with its number. */
  readonly fits: (beginning: string) => boolean;
}

const beginsWith =
  (mark: string, at = 0) =>
  (beginning: string): boolean =>
    beginning.startsWith(mark, at);

const beginsWithOneOf =
  (...marks: readonly string[]) =>
  (beginning: string): boolean =>
    marks.some((mark) => beginning.startsWith(mark));

/** Word, Excel and PowerPoint before 2007. A new file with a password lies in such a one as well. */
const OLD_OFFICE = "\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1";

/** What the app will not open (docs/DECISIONS.md, P10). */
const NEVER: readonly KnownFormat[] = [
  { name: "DjVu", fits: beginsWith("AT&TFORM") },
  { name: "KFX", fits: beginsWithOneOf("CONT\x01\0", "CONT\x02\0", "\xeaDRMION\xee") },
  { name: "LIT", fits: beginsWith("ITOLITLS") },
  { name: "CHM", fits: beginsWith("ITSF") },
  { name: "PDB", fits: (beginning) => /^.{60}(?:TEXtREAd|PNRdPPrs|zTXTGPlm)/s.test(beginning) },
  { name: "Audible", fits: (beginning) => /^.{4}(?:ftypaax|\x57\x90\x75\x36)/s.test(beginning) },
  { name: "WMA", fits: beginsWith("\x30\x26\xb2\x75\x8e\x66\xcf\x11") },
  { name: "AMR", fits: beginsWith("#!AMR") },
];

/**
 * Says why a file that no engine knows is refused: `FORMAT_NOT_TAKEN` with the name of its format, `FORMAT_OLD_OFFICE`, else
 * `FORMAT_UNKNOWN`. When the file cannot be read, it says that.
 */
export async function refuseUnknown(file: BookFile): Promise<Result<never>> {
  const firstBytes = await file.read(0, FIRST_BYTES);
  if (!firstBytes.ok) return firstBytes;
  return { ok: false, error: nameRefusal(charactersOf(firstBytes.value)) };
}

function nameRefusal(beginning: string): Failure {
  if (beginning.startsWith(OLD_OFFICE)) return { code: "FORMAT_OLD_OFFICE" };
  const never = NEVER.find(({ fits }) => fits(beginning));
  return never === undefined
    ? { code: "FORMAT_UNKNOWN" }
    : { code: "FORMAT_NOT_TAKEN", values: { format: never.name } };
}
