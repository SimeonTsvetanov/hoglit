// Makes the five files of the six voices: what the app fetches when a reader wants them.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { constants, gzipSync } from "node:zlib";
import type { VoiceFileName } from "@app/engines/narrator";
import { makeLists } from "./make-lists.ts";
import { NETWORKS, PROGRAM, type Source } from "./sources.ts";

/** The program that runs networks lies in a package of ours. */
const RUNTIME = "onnxruntime-web/ort-wasm-simd-threaded.wasm";
const ENGINES = import.meta.resolve("@app/engines/narrator");

/** Returns the SHA-256 of a file, as the app knows it. */
export const fingerprintOf = (bytes: Uint8Array): string =>
  createHash("sha256").update(bytes).digest("hex");

/** Returns the program that runs networks, as its package has it. */
const readRuntime = (): Buffer => readFileSync(createRequire(ENGINES).resolve(RUNTIME));

/** Returns the version of that package. */
export function readRuntimeVersion(): string {
  const manifest = join(createRequire(ENGINES).resolve(RUNTIME), "../../package.json");
  return (JSON.parse(readFileSync(manifest, "utf8")) as { readonly version: string }).version;
}

/** Fetches what others have published, and makes the files. */
export async function makeFiles(): Promise<ReadonlyMap<VoiceFileName, Uint8Array>> {
  const [stress, text, sound, program] = await Promise.all(
    [NETWORKS.stress, NETWORKS.text, NETWORKS.sound, PROGRAM].map(fetchSource),
  );
  if (!stress || !text || !sound || !program) throw new Error("A source is missing.");
  const lists = Buffer.from(readLists(program));
  const files = { runtime: readRuntime(), lists, stress, text, sound };
  return new Map(
    Object.entries(files).map(([name, bytes]) => [
      name as VoiceFileName, // because `Object.entries` forgets the names
      gzipSync(bytes, { level: constants.Z_BEST_COMPRESSION }),
    ]),
  );
}

async function fetchSource({ address, fingerprint }: Source): Promise<Buffer> {
  const answer = await fetch(address);
  if (!answer.ok) throw new Error(`${address} was answered with ${String(answer.status)}.`);
  const bytes = Buffer.from(await answer.arrayBuffer());
  if (fingerprintOf(bytes) === fingerprint) return bytes;
  throw new Error(`${address} is another file than the one we know. Look why before you take it.`);
}

/** Reads the lists out of the program, which is a ZIP. */
function readLists(program: Buffer): string {
  const folder = mkdtempSync(join(tmpdir(), "voices-"));
  try {
    const zip = join(folder, "program.zip");
    writeFileSync(zip, program);
    return makeLists((name) => {
      const { status, stdout } = spawnSync("unzip", ["-p", zip, `bgmtts3_fast/data/${name}`], {
        maxBuffer: 64 * 1024 * 1024,
      });
      if (status !== 0) throw new Error(`The program has no list ${name}.`);
      return stdout;
    });
  } finally {
    rmSync(folder, { recursive: true });
  }
}
