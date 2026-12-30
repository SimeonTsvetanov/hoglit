// Sharing with the window of a browser that is made up: which buttons there are, and what is no failure.
import { afterEach, describe, expect, it, vi } from "vitest";
import { shareWithBrowser } from "./web-save.ts";

const PICTURE = { name: "card.jpg", content: new Blob(["a picture"], { type: "image/jpeg" }) };
const share = vi.fn<(what: ShareData) => Promise<void>>();

afterEach(() => {
  vi.unstubAllGlobals();
  share.mockReset();
});

describe("sharing in a browser", () => {
  it("offers nothing where the browser has no window for it", () => {
    vi.stubGlobal("navigator", {});
    expect(shareWithBrowser()).toEqual({});
  });

  it("offers words alone where the window takes no files", () => {
    vi.stubGlobal("navigator", { share, canShare: () => false });
    expect(Object.keys(shareWithBrowser())).toEqual(["shareText"]);
  });

  it("hands the picture over as a file, and takes a closed window for an answer", async () => {
    vi.stubGlobal("navigator", { share, canShare: () => true });
    share.mockRejectedValue(new DOMException("closed", "AbortError"));
    await shareWithBrowser().sharePicture?.(PICTURE);
    const [file] = share.mock.calls[0]?.[0].files ?? [];
    expect([file?.name, file?.type, await file?.text()]).toEqual([
      "card.jpg",
      "image/jpeg",
      "a picture",
    ]);
  });

  it("does not hide a real failure", async () => {
    vi.stubGlobal("navigator", { share, canShare: () => true });
    share.mockRejectedValue(new Error("no"));
    await expect(shareWithBrowser().sharePicture?.(PICTURE)).rejects.toThrow("no");
  });
});
