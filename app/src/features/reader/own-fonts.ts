// The fonts that the reader has added, for the pages and for the sheet "Text". One that is taken away is only out of sight for
// six seconds, and "Undo" brings it back; nothing is written before they are over.
import {
  createSubscribers,
  type Failure,
  type ModuleContext,
  type PageFont,
  type PageFontFile,
  type Result,
  type Stored,
} from "@app/core/contracts";
import { OWN_FONT, type OwnFont } from "@app/core/library";
import { storagePort, storedFilesPort } from "@app/platform/storage";
import { useEffect, useSyncExternalStore } from "react";
import { loadFontFiles } from "./load-font-files.ts";

/** What the sheet shows of them. */
export interface OwnFontsView {
  /** In the order of their names, without the one that is about to go. */
  readonly fonts: readonly Stored<OwnFont>[];
  /** The one that "Undo" brings back. */
  readonly undoable: Stored<OwnFont> | undefined;
  /** Why one is still there. */
  readonly failure: Failure | undefined;
}

let view: OwnFontsView = { fonts: [], undoable: undefined, failure: undefined };
let loading: Promise<void> | undefined;
let removeForGood = (): Promise<void> => Promise.resolve();

const subscribers = createSubscribers((cause) => {
  console.error("A function given to subscribe of the own fonts failed. Repair it:", cause);
});

function show(change: Partial<OwnFontsView>): void {
  view = { ...view, ...change };
  subscribers.callAll();
}

const byName = (one: OwnFont, other: OwnFont): number => one.name.localeCompare(other.name);

/** Reads the list, once. A list that cannot be read counts as empty: a book has to open all the same. */
export function loadOwnFonts(context: ModuleContext): Promise<void> {
  loading ??= reloadOwnFonts(context).then((isRead) => {
    if (!isRead) loading = undefined; // so that the next book asks again
  });
  return loading;
}

/** Reads the list again, after a font was added. Returns whether it could be read. */
export async function reloadOwnFonts({ bodyOf }: ModuleContext): Promise<boolean> {
  const list = await bodyOf(storagePort).list(OWN_FONT);
  if (!list.ok) return false;
  const fonts = list.value.records.filter(({ id }) => id !== view.undoable?.id).toSorted(byName);
  show({ fonts });
  return true;
}

/** Finds the font of a stored setting. Nothing for one of ours, and for one that is gone. */
export const findOwnFont = (stored: string | undefined): Stored<OwnFont> | undefined =>
  view.fonts.find(({ id }) => id === stored);

/** Hears of every change. Returns the function that ends it. */
export const followOwnFonts = subscribers.add;

/** Returns the list, and draws the component again when it changes. */
export function useOwnFonts(context: ModuleContext): OwnFontsView {
  useEffect(() => {
    void loadOwnFonts(context);
  }, [context]);
  return useSyncExternalStore(subscribers.add, () => view);
}

/** Takes a font out of sight and offers "Undo". One that was taken away just before goes for good now. */
export function takeFontAway(context: ModuleContext, font: Stored<OwnFont>): void {
  void endFontRemoval();
  removeForGood = async () => {
    const loaded = await loadFontFiles();
    const removed = loaded.ok ? await loaded.value.removeFont(context, font) : loaded;
    if (!removed.ok) {
      show({ fonts: [...view.fonts, font].toSorted(byName), failure: removed.error });
    }
  };
  show({
    fonts: view.fonts.filter(({ id }) => id !== font.id),
    undoable: font,
    failure: undefined,
  });
}

/** Puts the font back into sight. */
export function undoFontRemoval(): void {
  const { undoable, fonts } = view;
  if (undoable === undefined) return;
  show({ fonts: [...fonts, undoable].toSorted(byName), undoable: undefined });
}

/** Removes the font for good that "Undo" could still bring back, if there is one. */
export async function endFontRemoval(): Promise<void> {
  if (view.undoable === undefined) return;
  show({ undoable: undefined });
  await removeForGood();
}

/** The fonts that were read since the app was opened. A font with one file more is another record, so it is read anew. */
const opened = new WeakMap<Stored<OwnFont>, Promise<Result<PageFont>>>();

/** Brings the files of a font from the device. */
export function openOwnFont(
  context: ModuleContext,
  font: Stored<OwnFont>,
): Promise<Result<PageFont>> {
  const opening = opened.get(font) ?? readFiles(context, font);
  opened.set(font, opening);
  return opening;
}

async function readFiles(
  { bodyOf }: ModuleContext,
  font: Stored<OwnFont>,
): Promise<Result<PageFont>> {
  const fail = (error: Failure): Result<PageFont> => {
    opened.delete(font); // the next choice tries again
    return { ok: false, error };
  };
  const files: PageFontFile[] = [];
  for (const { fingerprint, style, weight } of font.files) {
    const file = await bodyOf(storedFilesPort).open(fingerprint);
    if (!file.ok) return fail(file.error);
    if (file.value === undefined) return fail({ code: "OWN_FONT_GONE" });
    const bytes = await file.value.read(0, file.value.size);
    if (!bytes.ok) return fail(bytes.error);
    files.push({ bytes: bytes.value, style, weight });
  }
  // Not its own name: that can be the one of a font of ours, and a frame keeps the first that it is given under a name.
  const name = `own-${font.id.slice(0, 12)}-${String(files.length)}`;
  return { ok: true, value: { name, files } };
}
