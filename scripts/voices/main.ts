// The files of the six voices, which are too large for the repository. They lie in app/public/voices, where git leaves them out.
//   pnpm voices:bring   puts the files there that the app names, from the live app or, the first time, from their makers
//   pnpm voices:write   makes them anew from scripts/voices/sources.ts, and writes their names into the app
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { VOICE_PACK } from "@app/engines/narrator";
import { addressOfFile } from "@app/platform/voice";
import { format, resolveConfig } from "prettier";
import { readAppAddress } from "../publish/target.ts";
import { fingerprintOf, makeFiles, readRuntimeVersion } from "./make-files.ts";

const ROOT = join(import.meta.dirname, "../..");
const FOLDER = join(ROOT, "app/public/voices");
const PACK = join(ROOT, "packages/engines/src/narrator/pack.ts");

mkdirSync(FOLDER, { recursive: true });
await (process.argv[2] === "--write" ? writeAll() : bringMissing());

/** Makes them, and names them in the app. */
async function writeAll(): Promise<void> {
  const made = await makeFiles();
  const pack = Array.from(made, ([name, bytes]) => {
    const file = { name, bytes: bytes.length, fingerprint: fingerprintOf(bytes) };
    writeFileSync(join(FOLDER, addressOfFile(file)), bytes);
    process.stdout.write(`${addressOfFile(file)}: ${String(bytes.length)} bytes\n`);
    return file;
  });
  const [head = ""] = readFileSync(PACK, "utf8").split("export const VOICE_PACK");
  const named = head.replace(
    /RUNTIME_VERSION = ".*"/,
    `RUNTIME_VERSION = "${readRuntimeVersion()}"`,
  );
  const code = `${named}export const VOICE_PACK: readonly VoiceFile<VoiceFileName>[] = ${JSON.stringify(pack)};\n`;
  writeFileSync(PACK, await format(code, { ...(await resolveConfig(PACK)), filepath: PACK }));
}

/** Puts what is missing there. Every file has to be the very one that the app names, or no reader could use it. */
async function bringMissing(): Promise<void> {
  const missing = VOICE_PACK.filter((file) => !existsSync(join(FOLDER, addressOfFile(file))));
  if (missing.length === 0) return;
  let made: Awaited<ReturnType<typeof makeFiles>> | undefined;
  for (const file of missing) {
    const live = await fetchLive(addressOfFile(file));
    made = live === undefined ? (made ?? (await makeFiles())) : made;
    const bytes = live ?? made?.get(file.name);
    if (bytes === undefined || fingerprintOf(bytes) !== file.fingerprint) {
      throw new Error(
        `${file.name} is not the file that the app names. Run \`pnpm voices:write\` and commit what it changes.`,
      );
    }
    writeFileSync(join(FOLDER, addressOfFile(file)), bytes);
    process.stdout.write(`${addressOfFile(file)}: ${live ? "from the live app" : "made"}\n`);
  }
}

/** The app of yesterday has nearly always the same files. */
async function fetchLive(name: string): Promise<Uint8Array | undefined> {
  const answer = await fetch(`${readAppAddress()}/voices/${name}`).catch(() => undefined);
  if (!answer?.ok) return undefined;
  const bytes = new Uint8Array(await answer.arrayBuffer());
  return VOICE_PACK.some(({ fingerprint }) => fingerprint === fingerprintOf(bytes))
    ? bytes
    : undefined;
}
