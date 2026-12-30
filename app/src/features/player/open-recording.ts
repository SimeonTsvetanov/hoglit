// All that is needed to listen to a book, read from the storage. Its file is only opened: the browser reads what it plays.
import type { Edition, ModuleContext, Recording, Result, Stored } from "@app/core/contracts";
import { BOOK, type Book, EDITION, PLAYBACK_SPEED, RECORDING_SOUND } from "@app/core/library";
import { PLACE } from "@app/core/locator";
import {
  type OpenedFile,
  type StoredFilesPort,
  storagePort,
  storedFilesPort,
} from "@app/platform/storage";
import { AS_RECORDED, type RecordingSound } from "@app/engines/player";
import { takeWantedPlace } from "../../shell/reading/index.ts";
import { secondsToGoBack } from "./go-back-a-little.ts";

/** A recording that can be heard. */
export interface OpenedRecording {
  readonly edition: Stored<Edition>;
  readonly recording: Recording;
  /** Missing when its record was deleted or cannot be read: the sound plays without it. */
  readonly book: Book | undefined;
  /** As the player takes it. */
  readonly file: Blob | string;
  readonly cover: Blob | undefined;
  /** Where it goes on: where somebody wants to go, or the kept place, a little earlier after a long pause. */
  readonly startAt: number;
  readonly speed: number;
  readonly sound: RecordingSound;
}

/** A place so near to the end is the end: the book begins anew. */
const END_SECONDS = 2;

/** Opens the recording of a book where the listener was, or at its beginning. */
export async function openRecording(
  context: ModuleContext,
  bookId: string,
): Promise<Result<OpenedRecording>> {
  const wanted = takeWantedPlace(bookId)?.secondsBefore;
  const storage = context.bodyOf(storagePort);
  const files = context.bodyOf(storedFilesPort);
  const [edition, file, place, book, speed, sound] = await Promise.all([
    storage.read(EDITION, bookId),
    files.open(bookId),
    storage.read(PLACE, bookId),
    storage.read(BOOK, bookId),
    storage.read(PLAYBACK_SPEED, bookId),
    storage.read(RECORDING_SOUND, bookId),
  ]);
  if (!edition.ok) return edition;
  if (!file.ok) return file;
  // As in the reader: a place that is out of reach for a moment must not be written over by one at the beginning.
  if (!place.ok && place.error.code !== "RECORD_DAMAGED") return place;
  if (edition.value?.recording === undefined || file.value === undefined) {
    return { ok: false, error: { code: "FILE_NOT_READ", cause: "The recording is not here." } };
  }
  const { recording, cover } = edition.value;
  const kept = place.ok ? place.value : undefined;
  return {
    ok: true,
    value: {
      edition: edition.value,
      recording,
      book: book.ok ? book.value : undefined,
      file: await soundOf(file.value, recording),
      cover: await openCover(files, cover),
      startAt:
        wanted ?? placeToStart(recording, kept && [kept.locator.secondsBefore ?? 0, kept.movedAt]),
      speed: (speed.ok ? speed.value?.speed : undefined) ?? 1,
      sound: (sound.ok ? sound.value : undefined) ?? AS_RECORDED,
    },
  };
}

/**
 * What the player plays from. A file in the folder of the reader is played from its address, without loading it first. Only one
 * that holds several sounds, such as a ZIP, is loaded: an address leads to a whole file and not to a part of it.
 */
async function soundOf({ blob, place }: OpenedFile, { parts }: Recording): Promise<Blob | string> {
  if (blob !== undefined) return blob;
  if (place === undefined) throw new Error("An opened file has neither its bytes nor a place.");
  return parts.length === 1 ? place.address : (await fetch(place.address)).blob();
}

function placeToStart(
  { seconds }: Recording,
  kept: readonly [at: number, movedAt: number] | undefined,
): number {
  if (kept === undefined) return 0;
  const [at, movedAt] = kept;
  if (at >= seconds - END_SECONDS) return 0;
  return Math.max(0, at - secondsToGoBack(Date.now() - movedAt));
}

/** A cover is no reason to alarm the listener, so one that is not there is only missing. */
async function openCover(
  files: StoredFilesPort,
  cover: Edition["cover"],
): Promise<Blob | undefined> {
  if (cover === undefined) return undefined;
  const file = await files.open(cover.fingerprint);
  return file.ok ? file.value?.blob?.slice(0, file.value.size, cover.mediaType) : undefined;
}
