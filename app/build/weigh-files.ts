// What the built files weigh on their way to the reader, and what to say when they weigh too much.
import { gzipSync } from "node:zlib";

/** A file of the build: where the browser asks for it, and what is in it. */
export interface BuiltFile {
  readonly address: string;
  readonly content: string | Uint8Array;
}

/** Files that share a limit. */
interface FileGroup {
  readonly files: readonly BuiltFile[];
  /** The most that they may weigh together, in bytes. */
  readonly limit: number;
  /** What they are, as the beginning of a sentence: "The files kept at the first visit". */
  readonly what: string;
  /** What to do when they are too heavy, as a whole sentence. */
  readonly nextStep: string;
}

/** Says what to do when a group of files is too heavy, and which ones to look at first. */
export function findWeightProblem({ files, limit, what, nextStep }: FileGroup): string | undefined {
  const weights = files
    .map(({ address, content }) => ({ address, bytes: weigh(content) }))
    .toSorted((a, b) => b.bytes - a.bytes);
  const total = weights.reduce((sum, { bytes }) => sum + bytes, 0);
  if (total <= limit) return undefined;
  const heaviest = weights.slice(0, 5).map(({ address, bytes }) => `${address} ${inKb(bytes)}`);
  return (
    `${what} weigh ${inKb(total)}, more than ${inKb(limit)}. ` +
    `The heaviest: ${heaviest.join(", ")}. ${nextStep}`
  );
}

/** Weighs a file as it travels: a server compresses text; a font or a picture is compressed already. */
function weigh(content: string | Uint8Array): number {
  return Math.min(Buffer.byteLength(content), gzipSync(content).length);
}

const inKb = (bytes: number): string => `${(bytes / 1000).toFixed(1)} KB`;
