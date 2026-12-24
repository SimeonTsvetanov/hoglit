// Node has addresses in memory like a browser, but no elements, so these are made up. A real browser draws in
// tests/e2e/pages/book-pages/showing.spec.ts.
import type { Publication } from "@app/core/contracts";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPictureAddresses } from "./picture-addresses.ts";

/** An element that shows this picture, and what was written on it. */
function makeElement(name: string, localName: "img" | "image" = "img") {
  const setAttribute = vi.fn();
  const made = { localName, getAttribute: () => name, setAttribute };
  return { element: made as unknown as Element, setAttribute }; // because Node has no elements
}

const givePicture =
  (mediaType = "image/png"): Publication["loadPicture"] =>
  () =>
    Promise.resolve({ ok: true, value: { bytes: Uint8Array.of(1, 2, 3), mediaType } });

describe("createPictureAddresses", () => {
  const spyOnAll = () => ({
    create: vi.spyOn(URL, "createObjectURL"),
    revoke: vi.spyOn(URL, "revokeObjectURL"),
    warn: vi.spyOn(console, "warn").mockImplementation(() => undefined),
  });
  let spies: ReturnType<typeof spyOnAll>;
  beforeEach(() => {
    spies = spyOnAll();
  });

  it("reads a picture once, however often it is shown, and gives its address back once", async () => {
    const loadPicture = vi.fn(givePicture());
    const pictures = createPictureAddresses({ loadPicture });
    const [first, second] = [makeElement("p1"), makeElement("p1", "image")];

    await pictures.draw([first.element, second.element]);
    const address: unknown = first.setAttribute.mock.calls[0]?.[1];
    expect(address).toMatch(/^blob:/);
    expect(first.setAttribute).toHaveBeenCalledExactlyOnceWith("src", address);
    expect(second.setAttribute).toHaveBeenCalledExactlyOnceWith("href", address);
    expect(loadPicture).toHaveBeenCalledOnce();

    pictures.release();
    pictures.release();
    expect(spies.revoke).toHaveBeenCalledExactlyOnceWith(address);
  });

  it.each([
    ["cannot be read", () => Promise.resolve({ ok: false, error: { code: "STORAGE_BLOCKED" } })],
    ["is unknown to the book", () => Promise.reject(new Error("The book has no such picture."))],
    ["is no picture", givePicture("text/html")],
  ] as readonly (readonly [string, Publication["loadPicture"]])[])(
    "leaves out a picture that %s, says so, and goes on",
    async (_, loadWrong) => {
      const loadPicture = vi.fn((name: string) =>
        name === "wrong" ? loadWrong(name) : givePicture()(name),
      );
      const [wrong, right] = [makeElement("wrong"), makeElement("right")];

      // The wrong one stands there twice, and is asked for and told of once.
      const elements = [wrong.element, wrong.element, right.element];
      await createPictureAddresses({ loadPicture }).draw(elements);
      expect(loadPicture).toHaveBeenCalledTimes(2);
      expect(wrong.setAttribute).not.toHaveBeenCalled();
      expect(right.setAttribute).toHaveBeenCalledOnce();
      expect(spies.warn).toHaveBeenCalledExactlyOnceWith(
        expect.stringContaining('"wrong"'),
        expect.any(Error),
      );
    },
  );

  it.each([
    ["arrives", givePicture()],
    ["fails", () => Promise.reject(new Error("The book is closed."))],
  ] as readonly (readonly [string, Publication["loadPicture"]])[])(
    "draws nothing and says nothing when the picture %s after the end",
    async (_, loadPicture) => {
      const asked = vi.fn(loadPicture);
      const pictures = createPictureAddresses({ loadPicture: asked });
      const { element, setAttribute } = makeElement("p1");

      const drawing = pictures.draw([element, makeElement("p2").element]);
      pictures.release();
      await drawing;
      expect(spies.create).not.toHaveBeenCalled();
      expect(setAttribute).not.toHaveBeenCalled();
      expect(spies.warn).not.toHaveBeenCalled();
      expect(asked).toHaveBeenCalledOnce(); // the second one is not even asked for
    },
  );
});
