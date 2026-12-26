// What the manifest promises about files from other apps is what the app does: the worker takes them at the same address, and
// the sounds that are named are those that the app knows.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { SHARED_FILES } from "../src/shared-files.ts";

interface Manifest {
  readonly share_target: {
    readonly action: string;
    readonly method: string;
    readonly enctype: string;
    readonly params: {
      readonly files: readonly { readonly name: string; readonly accept: readonly string[] }[];
    };
  };
  readonly file_handlers: readonly {
    readonly action: string;
    readonly accept: Readonly<Record<string, readonly string[]>>;
  }[];
}

const file = join(import.meta.dirname, "../public/manifest.webmanifest");
const manifest = JSON.parse(readFileSync(file, "utf8")) as Manifest; // as the file is today: a slip fails below

it("sends a shared file where the service worker waits for it", () => {
  expect(manifest.share_target).toMatchObject({
    action: SHARED_FILES.address,
    method: "POST",
    enctype: "multipart/form-data",
    params: { files: [{ name: SHARED_FILES.field }] },
  });
});

it("offers the app for the same endings when a file is shared and when it is opened", () => {
  const shared = manifest.share_target.params.files.flatMap(({ accept }) => accept);
  const opened = manifest.file_handlers.flatMap(({ accept }) => Object.values(accept).flat());
  expect(opened).toEqual(
    expect.arrayContaining([".epub", ".fb2", ".txt", ".zip", ".m4b", ".m4a", ".mp3"]),
  );
  expect(shared.filter((kind) => kind.startsWith(".")).toSorted()).toEqual(opened.toSorted());
});
