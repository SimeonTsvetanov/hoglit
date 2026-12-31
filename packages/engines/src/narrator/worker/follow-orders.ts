// What the worker does with each order. Apart from the worker itself, so that a test can give the orders too.
import type { Result } from "@app/core/contracts";
import { readLists } from "../lists.ts";
import { writeWave } from "../sound/write-wave.ts";
import { createTextReader, type HalfRead } from "../text/read-text.ts";
import { takeStresses } from "../text/stress-model.ts";
import type { NarratorAnswer, NarratorOrder, VoiceFiles } from "./messages.ts";
import type { Networks, openNetworks } from "./networks.ts";

/** What is there once the files are open. */
interface Voices {
  readonly read: (text: string) => HalfRead;
  readonly networks: Networks;
}

const unpack = (file: Blob): Response =>
  new Response(file.stream().pipeThrough(new DecompressionStream("gzip")));

/**
 * Returns what follows the orders, one after the other: the networks need a second to open, and answer one question at a time. It
 * never throws.
 *
 * @param open - Opens the networks: a test gives small ones.
 */
export function createFollower(
  open: typeof openNetworks,
): (order: NarratorOrder) => Promise<NarratorAnswer> {
  let voices: Voices | undefined;
  let last: Promise<unknown> = Promise.resolve();
  const follow = async (order: NarratorOrder): Promise<NarratorAnswer> => {
    try {
      if (order.kind === "open") {
        voices = await openVoices(order.files, open);
        return { ok: true, value: {} };
      }
      if (voices === undefined) return fail("The voices are not open.");
      return { ok: true, value: await carryOut(voices, order) };
    } catch (cause) {
      return fail(cause);
    }
  };
  return (order) => {
    const answer = last.then(() => follow(order));
    last = answer;
    return answer;
  };
}

const fail = (cause: unknown): Result<never> => ({
  ok: false,
  error: { code: "VOICE_FAILED", cause: String(cause) },
});

async function openVoices(files: VoiceFiles, open: typeof openNetworks): Promise<Voices> {
  const [runtime, stress, text, sound] = await Promise.all(
    [files.runtime, files.stress, files.text, files.sound].map((file) =>
      unpack(file).arrayBuffer(),
    ),
  );
  if (!runtime || !stress || !text || !sound) throw new Error("A file is missing.");
  const lists = readLists(await unpack(files.lists).text());
  const networks = await open({ runtime, stress, text, sound });
  return { read: createTextReader(lists), networks };
}

async function carryOut(
  { read, networks }: Voices,
  order: Exclude<NarratorOrder, { readonly kind: "open" }>,
): Promise<Extract<NarratorAnswer, { readonly ok: true }>["value"]> {
  if (order.kind === "read") {
    const { questions, finish } = read(order.text);
    for (const question of questions) {
      takeStresses(question, await networks.findStresses(question));
    }
    return { parts: finish() };
  }
  const { sounds, pause, voice, speed } = order.part;
  const points = await networks.speak(sounds, { voice, speed });
  return { wave: writeWave(points, pause / speed) };
}
