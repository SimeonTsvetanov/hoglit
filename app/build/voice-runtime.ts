// Keeps the program that runs the networks of our voices out of the app. ONNX Runtime Web names its file of 15 MB in its own script, so
// Vite would put it beside the app. Ours comes with the voices, and the worker hands it over as bytes
// (packages/engines/src/narrator/worker/networks.ts).
import { globSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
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
 * Keeps the files of the voices out of the Android app, also where `pnpm voices:bring` has put them into `app/public`: they would make
 * it four times as large, and it fetches them from the web app.
 */
export function leaveOutVoiceFiles(): Plugin {
  let folder = "";
  return {
    name: "voice-files",
    apply: (_, { mode }) => mode === "android",
    configResolved: ({ root, build }) => {
      folder = resolve(root, build.outDir);
    },
    closeBundle: () => {
      for (const file of globSync("voices/*.bin", { cwd: folder })) rmSync(join(folder, file));
    },
  };
}
