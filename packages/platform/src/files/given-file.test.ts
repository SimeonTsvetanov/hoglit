// That a file is read in parts and that a lost one is a failure. The kit asks the same of every body; here one can also see
// how much is read.
import { describe, expect, it, vi } from "vitest";
import { giveFile } from "./given-file.ts";

describe("giveFile", () => {
  it("reads nothing before it is asked, and then only the part", async () => {
    const file = new File(["I went to the woods"], "walden.epub");
    const slice = vi.spyOn(file, "slice");
    const readAll = vi.spyOn(file, "arrayBuffer");
    const given = giveFile(file);
    expect(given).toMatchObject({ name: "walden.epub", size: 19 });
    expect(slice).not.toHaveBeenCalled();
    expect(await given.read(2, 6)).toEqual({ ok: true, value: new TextEncoder().encode("went") });
    expect(slice).toHaveBeenCalledExactlyOnceWith(2, 6);
    expect(readAll).not.toHaveBeenCalled();
  });

  it("answers with the error of the browser when the file has gone", async () => {
    const cause = new DOMException("The file could not be found", "NotFoundError");
    const lost = new Blob();
    vi.spyOn(lost, "arrayBuffer").mockRejectedValue(cause);
    const file = new File([], "walden.epub");
    vi.spyOn(file, "slice").mockReturnValue(lost);
    expect(await giveFile(file).read(0, 1)).toEqual({
      ok: false,
      error: { code: "FILE_NOT_READ", cause },
    });
  });
});
