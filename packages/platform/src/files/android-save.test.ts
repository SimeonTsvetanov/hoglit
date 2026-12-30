// Saving on a bridge that is made up. A real phone is asked in tests/e2e/android.
import type { BookFile } from "@app/core/contracts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createAndroidSave,
  createAndroidShare,
  createAndroidSharePicture,
  createAndroidTranslate,
  type SaveBridge,
} from "./android-save.ts";

const TEXT = "Морето. ".repeat(100_000);
const FILE = { name: "Notes.md", content: new Blob([TEXT], { type: "text/markdown" }) };

/** Reads a piece as a browser does: Node has no `FileReader`. */
class MadeUpReader extends EventTarget {
  result = "";
  readAsDataURL(piece: Blob): void {
    void piece.arrayBuffer().then((bytes) => {
      this.result = `data:;base64,${btoa(Array.from(new Uint8Array(bytes), (byte) => String.fromCharCode(byte)).join(""))}`;
      this.dispatchEvent(new Event("load"));
    });
  }
}

beforeEach(() => {
  vi.stubGlobal("FileReader", MadeUpReader);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

function createPhone(refuseAt = Infinity, address: string | undefined = "content://notes") {
  const written: string[] = [];
  const nativePromise = vi.fn<SaveBridge["nativePromise"]>((_plugin, method, options) => {
    if (method === "create") return Promise.resolve(address === "" ? undefined : { address });
    if (method === "append") {
      if (written.length === refuseAt) return Promise.reject(new Error("The device is full."));
      written.push(atob((options as { bytes: string }).bytes)); // because the test sends nothing else
    }
    return Promise.resolve();
  });
  return { written, nativePromise, save: createAndroidSave({ nativePromise }) };
}

describe("saving on Android", () => {
  it("writes the whole file piece by piece to where the reader wants it", async () => {
    const { save, written, nativePromise } = createPhone();
    expect(await save(FILE)).toEqual({ ok: true, value: true });
    expect(nativePromise).toHaveBeenNthCalledWith(1, "Save", "create", {
      name: "Notes.md",
      mediaType: "text/markdown",
    });
    expect(written.length).toBeGreaterThan(1);
    const bytes = Uint8Array.from(written.join(""), (letter) => letter.charCodeAt(0));
    expect(new TextDecoder().decode(bytes)).toBe(TEXT);
  });

  it("writes a file of which there is no Blob, and never asks for all of it at once", async () => {
    const { save, written } = createPhone();
    const bytes = new TextEncoder().encode(TEXT);
    const asked: number[] = [];
    const read: BookFile["read"] = (from, to) => {
      asked.push(to - from);
      return Promise.resolve({ ok: true, value: bytes.slice(from, to) });
    };
    const content = { type: "application/zip", size: bytes.length, read };
    expect(await save({ name: "Backup.zip", content })).toEqual({ ok: true, value: true });
    expect(written.join("")).toHaveLength(bytes.length);
    expect(Math.max(...asked)).toBeLessThan(bytes.length);
  });

  it("writes nothing when the reader closes the window", async () => {
    const { save, written } = createPhone(Infinity, "");
    expect(await save(FILE)).toEqual({ ok: true, value: false });
    expect(written).toEqual([]);
  });

  it("leaves no half file behind when the device is full", async () => {
    const { save, nativePromise } = createPhone(1);
    expect(await save(FILE)).toMatchObject({ ok: false, error: { code: "FILE_NOT_SAVED" } });
    expect(nativePromise).toHaveBeenLastCalledWith("Save", "discard", {
      address: "content://notes",
    });
  });

  it("hands words to the window of the system", async () => {
    const { nativePromise } = createPhone();
    await createAndroidShare({ nativePromise })("The sea was calm.");
    expect(nativePromise).toHaveBeenCalledWith("Save", "share", { text: "The sea was calm." });
  });

  it("asks for a translation with the words for the app and the address for a phone without it", async () => {
    const { nativePromise } = createPhone();
    await createAndroidTranslate({ nativePromise })(" Морето беше тихо. ", "en");
    expect(nativePromise).toHaveBeenCalledWith("Save", "translate", {
      text: "Морето беше тихо.",
      address:
        "https://translate.google.com/?sl=auto&tl=en&text=%D0%9C%D0%BE%D1%80%D0%B5%D1%82%D0%BE+%D0%B1%D0%B5%D1%88%D0%B5+%D1%82%D0%B8%D1%85%D0%BE.&op=translate",
    });
  });
});

describe("a picture for another app on Android", () => {
  it("goes over with its name, its kind and all of its bytes", async () => {
    const { nativePromise } = createPhone();
    const content = new Blob(["a picture"], { type: "image/jpeg" });
    await createAndroidSharePicture({ nativePromise })({ name: "card.jpg", content });
    expect(nativePromise).toHaveBeenCalledExactlyOnceWith("Save", "sharePicture", {
      name: "card.jpg",
      mediaType: "image/jpeg",
      bytes: btoa("a picture"),
    });
  });
});
