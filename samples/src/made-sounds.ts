// Recordings that a test makes for itself, so that no recording of anybody lies here. They are silent, small, and real: a
// browser plays them.

/** Where a chapter begins, in seconds, and what it is called. */
interface MadeChapter {
  readonly title: string;
  readonly startsAt: number;
}

/** What an MP3 file says about itself. What is left out is not in the file. */
export interface MadeSound {
  readonly seconds: number;
  readonly title?: string;
  /** Of an audiobook, the title of the book. */
  readonly album?: string;
  readonly author?: string;
  readonly track?: number;
  readonly chapters?: readonly MadeChapter[];
  /** A picture as PNG. */
  readonly picture?: Uint8Array;
}

/** MPEG 1, layer 3, 32 kilobits a second, 44 100 hertz, one channel. */
const FRAME_HEAD = [0xff, 0xfb, 0x10, 0xc4];
const FRAME_BYTES = 104;
const SAMPLES_IN_FRAME = 1152;
const HERTZ = 44_100;

const encoder = new TextEncoder();

/** Puts parts one behind the other. An array, because a long sound has more of them than a call takes arguments. */
function joinAll(parts: readonly Uint8Array[]): Uint8Array<ArrayBuffer> {
  const all = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of parts) {
    all.set(part, at);
    at += part.length;
  }
  return all;
}

const join = (...parts: readonly Uint8Array[]): Uint8Array<ArrayBuffer> => joinAll(parts);

/** Writes a number in four bytes, the largest first; in a tag only seven bits of each byte are used. */
const inFourBytes = (number: number, bits: 7 | 8 = 8): Uint8Array =>
  Uint8Array.from([3, 2, 1, 0], (place) => (number >>> (place * bits)) & (2 ** bits - 1));

/** One entry of a tag in ID3 2.4. */
const entry = (name: string, content: Uint8Array): Uint8Array =>
  join(encoder.encode(name), inFourBytes(content.length, 7), new Uint8Array(2), content);

/** An entry with a text. The 3 in front says that it is UTF-8. */
const textEntry = (name: string, text: string): Uint8Array =>
  entry(name, join(Uint8Array.of(3), encoder.encode(text)));

function chapterEntry(
  { title, startsAt }: MadeChapter,
  number: number,
  endsAt: number,
): Uint8Array {
  const nowhere = inFourBytes(0xffffffff); // no place in bytes: the times say it
  const times = join(inFourBytes(startsAt * 1000), inFourBytes(endsAt * 1000), nowhere, nowhere);
  return entry(
    "CHAP",
    join(encoder.encode(`c${String(number)}\0`), times, textEntry("TIT2", title)),
  );
}

/** Makes an MP3 file with so many seconds of silence. */
export function makeMp3(sound: MadeSound): Uint8Array<ArrayBuffer> {
  const { seconds, title, album, author, track, chapters = [], picture } = sound;
  const entries = [
    ...(title === undefined ? [] : [textEntry("TIT2", title)]),
    ...(album === undefined ? [] : [textEntry("TALB", album)]),
    ...(author === undefined ? [] : [textEntry("TPE1", author)]),
    ...(track === undefined ? [] : [textEntry("TRCK", String(track))]),
    ...chapters.map((chapter, at) =>
      chapterEntry(chapter, at, chapters[at + 1]?.startsAt ?? seconds),
    ),
    // The 3 after the type of the picture says that it is the cover.
    ...(picture === undefined
      ? []
      : [entry("APIC", join(encoder.encode("\0image/png\0\u0003\0"), picture))]),
  ];
  const tag = joinAll(entries);
  const head = join(encoder.encode("ID3\u0004\0\0"), inFourBytes(tag.length, 7));
  const frame = new Uint8Array(FRAME_BYTES);
  frame.set(FRAME_HEAD);
  const count = Math.ceil((seconds * HERTZ) / SAMPLES_IN_FRAME);
  const frames = Array<Uint8Array>(count).fill(frame);
  return joinAll(entries.length === 0 ? frames : [head, tag, ...frames]);
}

/** Makes a WAV file with so many seconds of silence. */
export function makeWav(seconds: number): Uint8Array<ArrayBuffer> {
  const hertz = 8_000;
  const bytes = new Uint8Array(44 + seconds * hertz).fill(128); // 128 is silence when a sample has one byte
  const view = new DataView(bytes.buffer);
  bytes.set(encoder.encode("RIFF____WAVEfmt "));
  view.setUint32(4, bytes.length - 8, true);
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // not packed
  view.setUint16(22, 1, true); // one channel
  view.setUint32(24, hertz, true);
  view.setUint32(28, hertz, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  bytes.set(encoder.encode("data"), 36);
  view.setUint32(40, seconds * hertz, true);
  return bytes;
}
