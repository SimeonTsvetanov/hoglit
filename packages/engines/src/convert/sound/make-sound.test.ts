// Recordings, there and back: no packet is lost, none comes twice, and the engine that opens recordings reads what was written.
import type { BookFile, Bytes, SoundBook, SoundOpener } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import type { SoundTarget } from "@app/core/convert";
import { engineAudiofile } from "@app/engines/audiofile";
import { fileOf } from "@app/engines/books/kit";
import { describe, expect, it } from "vitest";
import { convertSound, findSoundTargets } from "./make-sound.ts";
import { planFiles } from "./plan-chapters.ts";
import { BORROWED, framesIn, makeM4b, makeMp3 } from "./test/made-sounds.ts";

/** Frames of 26 milliseconds each: the second chapter begins in the middle of one, as they do. */
const FRAMES = 1000;
const CHAPTERS = [
  { title: "Глава 1", startsAt: 0 },
  { title: "Глава 2", startsAt: 10.01 },
  { title: "Глава 3", startsAt: 20 },
];
const CUTS = [0, 383, 766, FRAMES];

const soundOpener = async (): Promise<SoundOpener> => {
  const opener = await engineAudiofile.opens?.opener();
  if (opener?.medium !== "audio") throw new Error("This engine opens no recording.");
  return opener;
};

const open = async (file: BookFile): Promise<SoundBook> =>
  valueOf(await (await soundOpener()).open(file));

const bytesOf = async (file: BookFile): Promise<Bytes> => valueOf(await file.read(0, file.size));

const following = (signal = new AbortController().signal, onProgress = (): void => undefined) => ({
  signal,
  onProgress,
});

async function convert(file: BookFile, target: SoundTarget): Promise<BookFile> {
  const sound = await open(file);
  expect(valueOf(await findSoundTargets(file, sound))).toContain(target);
  const made = valueOf(await convertSound(file, sound, target, following()));
  if (made === undefined) throw new Error("The conversion stopped by itself.");
  return made.file;
}

/** Opens a ZIP as the app does, and returns the files in it. */
async function unzip(file: BookFile): Promise<readonly Bytes[]> {
  const [book] = await (
    await soundOpener()
  ).gather([{ name: "a.zip", size: file.size, read: file.read }]);
  if (book === undefined) throw new Error("There is no book in the ZIP.");
  const { recording } = await open(book.file);
  return Promise.all(
    recording.parts.map(async ({ from, to }) => valueOf(await book.file.read(from, to))),
  );
}

describe("an MP3", () => {
  it("is cut at its chapters, and each frame brings what it needs of those before it", async () => {
    const source = makeMp3(FRAMES, CHAPTERS);
    const files = await unzip(await convert(fileOf(source), "mp3s"));
    const before = framesIn(source);
    expect(files).toHaveLength(3);
    for (const [at, file] of files.entries()) {
      const [from = 0, to = 0] = CUTS.slice(at);
      const [, ...frames] = framesIn(file);
      // Behind a cut stand the frame that carries bytes, and one that is played and not heard.
      const brought = from === 0 ? 0 : 2;
      expect(frames.slice(brought)).toEqual(before.slice(from, to));
      if (brought === 0) continue;
      const [carrier, early] = frames;
      expect(carrier?.borrowed).toBe(0);
      expect(early).toEqual(before[from - 1]);
      expect(carrier?.sound.slice(-BORROWED)).toEqual(before[from - 2]?.sound.slice(-BORROWED));
    }
  });

  it("of half the rate brings two frames, because they are half as long", async () => {
    const source = makeMp3(
      FRAMES,
      [CHAPTERS[0], { title: "2", startsAt: 13 }].filter(isThere),
      "slow",
    );
    const [, second] = await unzip(await convert(fileOf(source), "mp3s"));
    const [, , ...frames] = framesIn(second ?? new Uint8Array());
    expect(frames).toEqual(framesIn(source).slice(498 - 2));
  });

  it("is made of many, with a chapter for each, and says what it is", async () => {
    const files = ["a 1.mp3", "a 2.mp3"].map((name) => ({ name, ...fileOf(makeMp3(FRAMES)) }));
    const [book] = await (await soundOpener()).gather(files);
    if (book === undefined) throw new Error("The files are no book.");
    const made = await convert(book.file, "mp3");
    expect(framesIn(await bytesOf(made))).toHaveLength(1 + 2 * FRAMES);
    const { title, authors, recording } = await open(made);
    expect({ title, authors }).toEqual({ title: "Горският път", authors: ["Иван Вазов"] });
    expect(recording.chapters).toHaveLength(2);
    expect(recording.chapters[1]?.startsAt).toBeCloseTo((FRAMES * 1152) / 44_100, 2);
    expect(recording.seconds).toBeCloseTo((2 * FRAMES * 1152) / 44_100, 1);
  });

  it("keeps more chapters than one list can hold", async () => {
    const chapters = Array.from({ length: 300 }, (_, at) => ({
      title: `N${String(at)}`,
      startsAt: at / 12,
    }));
    const made = await convert(fileOf(makeMp3(FRAMES, chapters)), "mp3");
    expect((await open(made)).recording.chapters).toHaveLength(300);
  });

  it("of two kinds is never made one file", async () => {
    const files = [makeMp3(FRAMES), makeMp3(FRAMES, [], "slow")];
    const named = files.map((bytes, at) => ({ name: `${String(at)}.mp3`, ...fileOf(bytes) }));
    const [book] = await (await soundOpener()).gather(named);
    if (book === undefined) throw new Error("The files are no book.");
    expect(valueOf(await findSoundTargets(book.file, await open(book.file)))).toEqual(["mp3s"]);
  });
});

describe("an M4B", () => {
  it("is cut and joined without losing a packet, and its chapters stay where they were", async () => {
    const source = await makeM4b(FRAMES, CHAPTERS);
    const files = await unzip(await convert(fileOf(source), "m4as"));
    expect(files).toHaveLength(3);
    const named = files.map((bytes, at) => ({ name: `${String(at)}.m4a`, ...fileOf(bytes) }));
    const [book] = await (await soundOpener()).gather(named);
    if (book === undefined) throw new Error("The files are no book.");
    const { recording } = await open(await convert(book.file, "m4b"));
    expect(recording.chapters.map(({ title }) => title)).toEqual(
      CHAPTERS.map(({ title }) => title),
    );
    // One packet before each cut came along, and a packet has 23 milliseconds.
    for (const [at, { startsAt }] of recording.chapters.entries()) {
      expect(Math.abs(startsAt - (CHAPTERS[at]?.startsAt ?? 0))).toBeLessThan(0.08);
    }
  });

  it("has the same sound as one file", async () => {
    const source = await makeM4b(FRAMES, CHAPTERS);
    const soundIn = (bytes: Bytes): Bytes => bytes.slice(-23_100);
    const again = await bytesOf(await convert(fileOf(source), "m4b"));
    expect(soundIn(again)).toEqual(soundIn(source));
  });
});

it("stops when it is asked to, and says when the file is gone", async () => {
  const file = fileOf(makeMp3(FRAMES, CHAPTERS));
  const sound = await open(file);
  const stopped = await convertSound(file, sound, "mp3s", following(AbortSignal.abort()));
  expect(stopped).toEqual({ ok: true, value: undefined });
  const error = { code: "FILE_NOT_READ" } as const;
  const gone: BookFile = { size: file.size, read: () => Promise.resolve({ ok: false, error }) };
  expect(await convertSound(gone, sound, "mp3", following())).toEqual({ ok: false, error });
});

it("cuts a long recording without chapters about every half hour", () => {
  const recording = { seconds: 7300, chapters: [], parts: [] };
  expect(planFiles(recording, "", true).map(({ startsAt }) => startsAt)).toEqual([
    0, 1825, 3650, 5475,
  ]);
  expect(planFiles({ ...recording, seconds: 2600 }, "", true)).toHaveLength(1);
});

const isThere = <Value>(value: Value | undefined): value is Value => value !== undefined;
