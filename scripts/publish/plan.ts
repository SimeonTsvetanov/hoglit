// What `--dry-run` prints: everything a publication would send, without sending it.
import { writeHeadersText } from "@app/app/server-headers";
import type { BuiltFile } from "./built-files.ts";
import { COMPATIBILITY_DATE, type Target } from "./target.ts";

/** Describes a publication: the Worker, each file with its hash, size and type, and the headers. */
export function describePlan(
  files: readonly BuiltFile[],
  { worker, address, rules }: Target,
): string {
  const bytes = files.reduce((sum, { content }) => sum + content.byteLength, 0);
  return [
    `Worker ${worker} (${COMPATIBILITY_DATE}) at ${address}`,
    `${String(files.length)} files, ${bytes.toLocaleString("en")} bytes`,
    "",
    ...files.map(({ path, hash, content, contentType }) =>
      [hash, String(content.byteLength).padStart(9), path, `(${contentType})`].join("  "),
    ),
    "",
    "Headers",
    "",
    writeHeadersText(rules),
  ].join("\n");
}
