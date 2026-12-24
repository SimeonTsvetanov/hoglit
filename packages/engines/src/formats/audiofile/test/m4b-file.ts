// An M4B file without its sound: the lists at its beginning are all that the engine reads. Written after ISO/IEC 14496-12; the
// chapters are in the form of Nero, `chpl`, which most programs for audiobooks write.
import type { Bytes } from "@app/core/contracts";

interface MadeM4b {
  readonly seconds: number;
  readonly title: string;
  readonly chapters: readonly { readonly title: string; readonly startsAt: number }[];
}

/** So many units make a second in the lists. */
const TIME_SCALE = 1000;

const encoder = new TextEncoder();

/** Numbers of one, two, four or eight bytes, texts and other parts, one behind the other. */
type Part = Uint8Array | string | { readonly of: 1 | 2 | 4 | 8; readonly value: number };

const byte = (value: number): Part => ({ of: 1, value });
const short = (value: number): Part => ({ of: 2, value });
const long = (value: number): Part => ({ of: 4, value });

function join(parts: readonly Part[]): Bytes {
  const bytes = parts.flatMap((part): readonly number[] => {
    if (typeof part === "string") {
      // The names of the parts are in Latin letters, where "©" is one byte.
      return Array.from(part, (letter) => letter.charCodeAt(0));
    }
    if (part instanceof Uint8Array) return [...part];
    const { of, value } = part;
    return Array.from({ length: of }, (_, at) => Math.floor(value / 256 ** (of - 1 - at)) % 256);
  });
  return Uint8Array.from(bytes);
}

function box(name: string, ...parts: readonly Part[]): Bytes {
  const content = join(parts);
  return join([long(content.length + 8), name, content]);
}

const zeros = (count: number): Part => new Uint8Array(count);

/** Makes the file. */
export function makeM4b({ seconds, title, chapters }: MadeM4b): Bytes {
  const duration = long(seconds * TIME_SCALE);
  const times = [zeros(12), long(TIME_SCALE), duration];
  const list = chapters.flatMap((chapter): readonly Part[] => {
    const name = encoder.encode(chapter.title);
    // Counted in steps of 100 nanoseconds.
    return [{ of: 8, value: chapter.startsAt * 10_000_000 }, byte(name.length), name];
  });
  const sound = box(
    "mp4a",
    zeros(6),
    short(1),
    zeros(8),
    short(1),
    short(16),
    zeros(4),
    long(44_100 * 65_536),
  );
  const samples = box("stbl", box("stsd", zeros(4), long(1), sound));
  const media = box(
    "mdia",
    box("mdhd", ...times, zeros(4)),
    box("hdlr", zeros(8), "soun", zeros(13)),
    box("minf", samples),
  );
  const track = box("trak", box("tkhd", zeros(12), long(1), zeros(4), duration, zeros(60)), media);
  const said = box("\u00a9nam", box("data", long(1), zeros(4), encoder.encode(title)));
  const tags = box("meta", zeros(4), box("hdlr", zeros(8), "mdir", zeros(13)), box("ilst", said));
  const user = box(
    "udta",
    box("chpl", byte(1), zeros(3), zeros(4), byte(chapters.length), ...list),
    tags,
  );
  return join([
    box("ftyp", "M4B ", zeros(4), "M4B mp42"),
    box("moov", box("mvhd", ...times, zeros(80)), track, user),
    box("mdat", zeros(1000)),
  ]);
}
