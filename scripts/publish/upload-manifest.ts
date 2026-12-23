// The list of files that opens an upload. It is computed and never typed: once a hash in a list typed by hand was cut short.
import { ExpectedFailure } from "../shared/expected-failure.ts";
import type { BuiltFile } from "./built-files.ts";

/** Path in the build → what stands there. */
export type UploadManifest = Readonly<
  Record<string, { readonly hash: string; readonly size: number }>
>;

/** Returns the list of files in the form of Cloudflare. The size is in bytes. */
export function makeUploadManifest(files: readonly BuiltFile[]): UploadManifest {
  return Object.fromEntries(
    files.map(({ path, hash, content }) => [path, { hash, size: content.byteLength }]),
  );
}

/**
 * Refuses a list with a hash that is not whole.
 *
 * Cloudflare takes a shorter one, says that the publication succeeded, and then answers for the file with HTTP 500 and
 * nothing in it (seen on 2026-12-23).
 *
 * @throws {@link ExpectedFailure} that names the files.
 */
export function refuseCutHashes(manifest: UploadManifest): void {
  const cut = Object.entries(manifest).filter(([, { hash }]) => !/^[0-9a-f]{32}$/.test(hash));
  if (cut.length === 0) return;
  throw new ExpectedFailure(
    `${cut.map(([path]) => path).join(", ")}: the hash is not 32 hex characters, and Cloudflare would answer for such a ` +
      "file with an error. Nothing was sent. Repair how scripts/publish/built-files.ts makes the hash.",
  );
}
