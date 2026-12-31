// The files that make the six voices. `pnpm voices:write` writes this list.
import type { VoiceFile } from "@app/platform/voice";
import type { VoiceFileName } from "./worker/messages.ts";

/** The version of ONNX Runtime Web whose program is among them. */
export const RUNTIME_VERSION = "1.31.1";

/** Every file, packed, with its size and its fingerprint. */
export const VOICE_PACK: readonly VoiceFile<VoiceFileName>[] = [
  {
    name: "runtime",
    bytes: 3827372,
    fingerprint: "2e0732a6750e924213588bd80dafd60046625a73101c5fb3bdfdd7263a4efde9",
  },
  {
    name: "lists",
    bytes: 777237,
    fingerprint: "ad8d2170c5dcc24479885331e8dd77a184ecb2d8e8cf0a57f8eabbaf237a3a78",
  },
  {
    name: "stress",
    bytes: 10148035,
    fingerprint: "3b2a4707d3495ddbaf0cf7ee4a6879c6c26403aac25ebc56bceacedd7b121c88",
  },
  {
    name: "text",
    bytes: 12737996,
    fingerprint: "646675fc371d4c57f17e6ee35f259a646f6a3d1508717fb3fde1914f1216a555",
  },
  {
    name: "sound",
    bytes: 17728825,
    fingerprint: "a6a322eae1dd2054aa25925180dcf45ec620f92f54086ff540f6a0330d309a64",
  },
];
