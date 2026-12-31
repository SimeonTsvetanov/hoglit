// Keeps the program that runs the networks of our voices out of the app. ONNX Runtime Web names its file of 15 MB in its own script, so
// Vite would put it beside the app a second time. Ours comes with the voices, and the worker hands it over as bytes
// (packages/engines/src/narrator/worker/networks.ts).
import { existsSync } from "node:fs";
import { join } from "node:path";
import { VOICE_PACK } from "@app/engines/narrator";
import { addressOfFile } from "@app/platform/voice";
import type { Plugin } from "vite";

const SCRIPT = /\/onnxruntime-web\/dist\/ort\.wasm\.bundle\.min\.mjs$/;
/** The words by which Vite finds the file. */
const FILE = /new URL\("ort-wasm-simd-threaded\.wasm",\s*import\.meta\.url\)\.href/g;

/** Takes the name of the file out of the script. Fails the build when it is no longer written like this. */
export function leaveOutVoiceRuntime(): Plugin {
  return {
    name: "voice-runtime",
    apply: "build",
    transform: {
      filter: { id: SCRIPT },
      handler(code) {
        const left = code.replaceAll(FILE, '""');
        if (left === code || left.includes('new URL("ort-wasm')) {
          this.error(
            "ONNX Runtime Web names its file in another way now. Correct FILE in app/build/voice-runtime.ts.",
          );
        }
        return { code: left, map: null };
      },
    },
  };
}

/**
 * Fails the build of the Android app when a file of the voices is missing: they are a part of it, and git leaves them out because of
 * their size. A browser fetches them when the reader asks, so the web app is built without them.
 */
export function demandVoiceFiles(): Plugin {
  let folder = "";
  return {
    name: "voice-files",
    apply: (_, { mode }) => mode === "android",
    configResolved: ({ publicDir }) => {
      folder = join(publicDir, "voices");
    },
    buildStart() {
      const missing = VOICE_PACK.map(addressOfFile).filter(
        (name) => !existsSync(join(folder, name)),
      );
      if (missing.length > 0) {
        this.error(
          `${missing.join(", ")}: run \`pnpm voices:bring\` first (docs/STACK.md, "Our own voices").`,
        );
      }
    },
  };
}
