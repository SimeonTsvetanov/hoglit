// The book that most tests of an import bring to the shelf, and how it leaves it. For tests only.
import { BOOK, EDITION, FILE } from "@app/core/library";
import { storagePort, storedFilesPort } from "@app/platform/storage";
import { createDevice, type Device, type MadeUpApp } from "./made-up-app.ts";
import { giveTale } from "./made-up-tales.ts";

/** The first letters of a picture of one point: a GIF, because nothing in them is more than a letter. */
export const PICTURE = "GIF89a\u0001\0\u0001\0";

/** A cover, as a tale names it. The type is wrong on purpose: what counts is what the bytes are. */
export const COVER = { picture: PICTURE, mediaType: "image/png" } as const;

/** A tale with a title, a cover and 12 words. */
export const SEA = giveTale("sea.tale", { title: "The sea", cover: COVER, words: 12 });

/** Makes a device whose persistence was promised already, so that no question comes between the calls. */
export function createQuietDevice(): Device {
  const device = createDevice();
  device.disk.isPersistent = true;
  return device;
}

/** Returns a record that the test has stored before. */
export function known<Found>(record: Found | undefined): Found {
  if (record === undefined) throw new Error("There is no such record. Import the book first.");
  return record;
}

/**
 * Takes a finished book with a corrected title off the shelf, as W1-45 will (docs/adr/001-what-a-reader-keeps.md, "What
 * stays when something is deleted"): its `file` goes, with its bytes and those of a cover that no other book has.
 */
export async function takeOffShelf({ context, look }: MadeUpApp, id: string): Promise<void> {
  const storage = context.bodyOf(storagePort);
  const files = context.bodyOf(storedFilesPort);
  const cover = (await look()).editions.find((edition) => edition.id === id)?.cover;
  await storage.change(BOOK, id, (before) => ({
    ...known(before),
    ...{ title: "The corrected sea", isOnShelf: false, isFinished: true },
  }));
  await storage.change(EDITION, id, (before) => ({ ...known(before), cover: undefined }));
  await storage.remove(FILE, id);
  await files.remove(id);
  const { editions } = await look();
  if (cover && !editions.some((edition) => edition.cover?.fingerprint === cover.fingerprint)) {
    await files.remove(cover.fingerprint);
  }
}
