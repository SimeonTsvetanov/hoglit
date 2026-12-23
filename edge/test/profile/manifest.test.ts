// Compares the manifest of edge.profile with the approved list of modules.
import { expect, it } from "vitest";
import { edgeProfile } from "../../src/profile/index.ts";

it("describes edge.profile as docs/architecture/modules.mjs does", async () => {
  // The path is a variable, because the compiler would look for types behind a written one, and the list has none.
  const path = "../../../docs/architecture/modules.mjs";
  // because the file is plain JavaScript; the comparison is what checks its content
  const paper = (await import(path)) as { readonly MODULES: readonly unknown[] };
  const { switchedOff, ...manifest } = edgeProfile;
  const off = switchedOff === "never" ? "—" : switchedOff.readerNotices;
  expect(paper.MODULES).toContainEqual(expect.objectContaining({ ...manifest, off }));
});
