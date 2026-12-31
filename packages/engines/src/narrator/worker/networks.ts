// The three networks of a voice, run by ONNX Runtime Web inside the worker, on one thread of the processor.
import * as ort from "onnxruntime-web/wasm";
import { layOut, makeNoise, numberSounds, POINTS_IN_A_MOMENT } from "../sound/lay-out.ts";
import type { StressQuestion } from "../text/stress-model.ts";

/** What the networks are asked. */
export interface Networks {
  /** Answers with one number for each vowel that could be stressed. */
  readonly findStresses: (question: StressQuestion) => Promise<Float32Array>;
  /** Returns the points of the sound, 24,000 for each second. */
  readonly speak: (
    sounds: string,
    how: { readonly voice: number; readonly speed: number },
  ) => Promise<Float32Array>;
}

/** The files, unpacked. */
interface NetworkFiles {
  readonly runtime: ArrayBuffer;
  readonly stress: ArrayBuffer;
  readonly text: ArrayBuffer;
  readonly sound: ArrayBuffer;
}

/** Opens them. It takes a second or more. */
export async function openNetworks(files: NetworkFiles): Promise<Networks> {
  ort.env.wasm.wasmBinary = files.runtime;
  ort.env.wasm.numThreads = 1; // more need a page that is cut off from all others, and the app talks to its server
  ort.env.logLevel = "error";
  const open = (file: ArrayBuffer): Promise<ort.InferenceSession> =>
    ort.InferenceSession.create(new Uint8Array(file), { executionProviders: ["wasm"] });
  const stress = await open(files.stress);
  const text = await open(files.text);
  const sound = await open(files.sound);
  return {
    findStresses: async (question) => pick(await stress.run(writeQuestion(question)), "logits"),
    speak: async (sounds, { voice, speed }) => {
      const tokens = numberSounds(sounds);
      const { h, style, dout } = await text.run({
        tokens: whole(tokens, [1, tokens.length]),
        voice: whole([voice], [1]),
      });
      if (h === undefined || style === undefined || dout === undefined) throw refuse("text");
      const { signs, places } = layOut(dout.data as Float32Array, speed);
      const points = signs.length * POINTS_IN_A_MOMENT;
      const made = await sound.run({
        h,
        style,
        idx: new ort.Tensor("int64", signs, [signs.length]),
        pos: new ort.Tensor("float32", places, [signs.length, 4]),
        noise: new ort.Tensor("float32", makeNoise(points), [1, points]),
      });
      return pick(made, sound.outputNames[0] ?? "");
    },
  };
}

/** The numbers of a question in the shapes in which the network of the stresses was trained. */
function writeQuestion(question: StressQuestion): Record<string, ort.Tensor> {
  const { words, pieces, wordOfPiece, letters, vowelPlaces, isVowelPlace, capitals } = question;
  const { longest, mostVowels } = question;
  return {
    ids: whole(pieces, [1, pieces.length]),
    att: whole(
      pieces.map(() => 1),
      [1, pieces.length],
    ),
    tok_word: whole(wordOfPiece, [1, pieces.length]),
    chars: whole(letters, [words.length, longest]),
    vpos: whole(vowelPlaces, [words.length, mostVowels]),
    vmask: new ort.Tensor("bool", Uint8Array.from(isVowelPlace, Number), [
      words.length,
      mostVowels,
    ]),
    cap: new ort.Tensor("float32", Float32Array.from(capitals), [words.length]),
  };
}

const whole = (numbers: readonly number[], shape: readonly number[]): ort.Tensor =>
  new ort.Tensor("int64", BigInt64Array.from(numbers, BigInt), shape);

function pick(answers: ort.InferenceSession.OnnxValueMapType, name: string): Float32Array {
  const answer = answers[name];
  if (answer === undefined) throw refuse(name);
  return answer.data as Float32Array;
}

const refuse = (name: string): Error =>
  new Error(`A network of the voices has no answer "${name}".`);
