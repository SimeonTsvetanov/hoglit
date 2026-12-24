// A font that the reader has added. Why each field is there: docs/adr/001-what-a-reader-keeps.md, "The settings".
import * as z from "zod/mini";
import {
  defineRecord,
  filledTextField,
  type RecordKind,
  refusalOf,
  type SchemasOf,
  wholeNumberField,
} from "../contracts/index.ts";

/** One file of the font, such as its bold italic. */
export interface OwnFontFile {
  /** The name under which its bytes lie beside those of the books. */
  readonly fingerprint: string;
  readonly bytes: number;
  readonly style: "normal" | "italic";
  /** As in CSS: "700", or "200 900" for a file that holds every weight between the two. */
  readonly weight: string;
}

/** A family of letters. Its id is the fingerprint of the first file, and stays when others join it. */
export interface OwnFont {
  /** What the font calls itself. */
  readonly name: string;
  readonly files: readonly OwnFontFile[];
  /** Whether one of the files has the Bulgarian letters. */
  readonly hasCyrillic: boolean;
}

const fileSchema = z.object(
  {
    fingerprint: filledTextField("files.fingerprint"),
    bytes: wholeNumberField("files.bytes", { min: 1 }),
    style: z.enum(["normal", "italic"], refusalOf("files.style", '"normal" or "italic"')),
    weight: filledTextField("files.weight"),
  } satisfies SchemasOf<OwnFontFile>,
  refusalOf("files", "a list of files, each with fingerprint, bytes, style and weight"),
);

const FILES = refusalOf("files", "a list with at least one file");

/** The kind `ownFont`. Its version is the number of the storage step that begins it. */
export const OWN_FONT: RecordKind<OwnFont> = defineRecord({
  name: "ownFont",
  version: 20,
  fields: {
    name: filledTextField("name"),
    files: z.array(fileSchema, FILES).check(z.minLength(1, FILES)),
    hasCyrillic: z.boolean(refusalOf("hasCyrillic", "true or false")),
  } satisfies SchemasOf<OwnFont>,
});
