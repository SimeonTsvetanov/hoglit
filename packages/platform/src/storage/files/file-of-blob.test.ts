import { describe, expect, it, vi } from "vitest";
import { fileOfBlob } from "./file-of-blob.ts";

const BLOB = new Blob(["a cover"]);

describe("fileOfBlob", () => {
  it("reads a part, and fewer bytes where the file ends", async () => {
    const { size, read } = fileOfBlob(BLOB);
    expect(size).toBe(7);
    const part = await read(2, 100);
    expect(part.ok && new TextDecoder().decode(part.value)).toBe("cover");
  });

  it("reads nothing but the part that is asked for", async () => {
    const readWhole = vi.spyOn(BLOB, "arrayBuffer");
    const slice = vi.spyOn(BLOB, "slice");
    await fileOfBlob(BLOB).read(0, 1);
    expect(readWhole).not.toHaveBeenCalled();
    expect(slice).toHaveBeenCalledExactlyOnceWith(0, 1);
  });

  it("hands the blob on as it is, for the browser", () => {
    expect(fileOfBlob(BLOB).blob).toBe(BLOB);
  });

  it("answers with a failure when the bytes are gone", async () => {
    const cause = new DOMException("The file was removed", "NotFoundError");
    const gone = new Blob(["x"]);
    const part = new Blob();
    vi.spyOn(part, "arrayBuffer").mockRejectedValue(cause);
    vi.spyOn(gone, "slice").mockReturnValue(part);
    expect(await fileOfBlob(gone).read(0, 1)).toEqual({
      ok: false,
      error: { code: "STORAGE_BLOCKED", cause },
    });
  });
});
