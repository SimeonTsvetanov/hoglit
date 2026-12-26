import type { GivenFile } from "@app/platform/files";
import { expect, it, vi } from "vitest";
import { watchReading } from "./watch-reading.ts";

const PLACE = { address: "/walden", size: 10 };

const fileThat = (read: GivenFile["read"]): GivenFile => ({
  name: "walden.epub",
  size: 10,
  place: PLACE,
  read,
});

it("tells how far a file is read, and stays the same file", async () => {
  const onRead = vi.fn();
  const watched = watchReading(
    fileThat((from, to) => Promise.resolve({ ok: true, value: new Uint8Array(to - from) })),
    onRead,
  );
  expect(watched).toMatchObject({ name: "walden.epub", size: 10, place: PLACE });
  expect(await watched.read(0, 4)).toMatchObject({ ok: true });
  await watched.read(4, 10);
  expect(onRead.mock.calls).toEqual([[4], [10]]);
});

it("tells nothing of a piece that could not be read", async () => {
  const onRead = vi.fn();
  const failure = { ok: false, error: { code: "FILE_NOT_READ" } } as const;
  const watched = watchReading(
    fileThat(() => Promise.resolve(failure)),
    onRead,
  );
  expect(await watched.read(0, 4)).toBe(failure);
  expect(onRead).not.toHaveBeenCalled();
});
