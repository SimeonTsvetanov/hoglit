// The bytes that belong to nothing. Files lie in the storage under their fingerprints, and what each one is stands in
// records: one that no record names is only lost space.
import type { ModuleContext, Result } from "@app/core/contracts";
import { EDITION, FILE, OWN_FONT } from "@app/core/library";
import { DICTIONARY } from "@app/core/lookup";
import { storagePort, type StoredFile, storedFilesPort } from "@app/platform/storage";
import { ARRIVAL } from "./records.ts";

/**
 * Removes those of the files that no record names. Another book can have the same cover, and the book itself may have stood
 * on the shelf before. Only for who holds the shelf: a file whose record is just being written has no name yet.
 *
 * @param fingerprints - The files to look at.
 * @param options - `except`: the ids of arrivals that are about to go, so what they name does not count.
 */
export async function removeUnnamed(
  context: ModuleContext,
  fingerprints: readonly string[],
  { except = [] }: { readonly except?: readonly string[] } = {},
): Promise<void> {
  const named = await findNamed(context, except);
  if (!named.ok) return;
  for (const fingerprint of fingerprints) {
    if (!named.value.has(fingerprint)) await context.bodyOf(storedFilesPort).remove(fingerprint);
  }
}

/**
 * Lists the whole files that no record names.
 *
 * @param options - As for {@link removeUnnamed}.
 * @returns A failure when nobody can tell: a list was refused, or a record that cannot be read may name any of them.
 */
export async function findUnnamed(
  context: ModuleContext,
  { except = [] }: { readonly except?: readonly string[] } = {},
): Promise<Result<readonly StoredFile[]>> {
  const files = await context.bodyOf(storedFilesPort).list();
  if (!files.ok) return files;
  const named = await findNamed(context, except);
  if (!named.ok) return named;
  return {
    ok: true,
    value: files.value.filter(({ fingerprint }) => !named.value.has(fingerprint)),
  };
}

/**
 * Finds the files that a record names. A new kind that names one gets its line here, or its files are taken for lost space:
 * app/test/named-files.test.ts fails then. The shell cannot know a kind of a feature, so that one has to move to the core.
 *
 * @returns A failure when a record cannot be read. It may name any file, and lost space is better than a lost book.
 */
async function findNamed(
  context: ModuleContext,
  except: readonly string[],
): Promise<Result<ReadonlySet<string | undefined>>> {
  const storage = context.bodyOf(storagePort);
  const originals = await storage.list(FILE);
  if (!originals.ok) return originals;
  const editions = await storage.list(EDITION);
  if (!editions.ok) return editions;
  const arrivals = await storage.list(ARRIVAL);
  if (!arrivals.ok) return arrivals;
  const fonts = await storage.list(OWN_FONT);
  if (!fonts.ok) return fonts;
  const dictionaries = await storage.list(DICTIONARY);
  if (!dictionaries.ok) return dictionaries;
  const staysOnItsWay = ({ id }: { readonly id: string }): boolean => !except.includes(id);
  const [unread] = [
    ...originals.value.unread,
    ...editions.value.unread,
    ...fonts.value.unread,
    ...dictionaries.value.unread,
    ...arrivals.value.unread.filter(staysOnItsWay),
  ];
  if (unread !== undefined) return { ok: false, error: unread.error };
  const named = new Set([
    ...originals.value.records.map(({ id }) => id),
    ...dictionaries.value.records.map(({ id }) => id),
    ...editions.value.records.map(({ cover }) => cover?.fingerprint),
    ...fonts.value.records.flatMap(({ files }) => files.map(({ fingerprint }) => fingerprint)),
    ...arrivals.value.records.filter(staysOnItsWay).map(({ editionId }) => editionId),
  ]);
  return { ok: true, value: named };
}
