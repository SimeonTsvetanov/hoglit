// What a body promises about the file window.
import { assertEqual, assertFails, valueOf } from "@app/core/contracts/kit";
import type { GivenFile } from "../port.ts";
import {
  awaitSoon,
  describeFiles,
  type FilesBench,
  type FilesCheck,
  filesCheck,
  type HeldFile,
  SEA,
  WALDEN,
} from "./bench.ts";

/** Taps, chooses, and returns the answer of the body. */
async function pick(
  { body, tap, choose }: FilesBench,
  files: readonly HeldFile[],
  several = files.length > 1,
): Promise<readonly GivenFile[]> {
  const answer = Promise.withResolvers<readonly GivenFile[]>();
  await tap(() => {
    answer.resolve(body.pick({ several }));
  });
  await choose(files);
  return awaitSoon(answer.promise, "The answer of pick");
}

/** The promises about picking. */
export const PICK_CHECKS: readonly FilesCheck[] = [
  filesCheck(
    "gives the file that was picked, or all of several, with name and bytes",
    async (bench) => {
      assertEqual(await describeFiles(await pick(bench, [WALDEN])), [WALDEN], "One file");
      const several = await describeFiles(await pick(bench, [SEA, WALDEN]));
      assertEqual(several, [SEA, WALDEN], "Two files");
    },
  ),
  filesCheck("reads any part of a file, and fewer bytes where the file ends", async (bench) => {
    const [file] = await pick(bench, [WALDEN]);
    if (file === undefined) throw new Error("The picked file was not given.");
    const readPart = async (from: number, to: number): Promise<string> =>
      new TextDecoder().decode(valueOf(await file.read(from, to), "a part of the file"));
    assertEqual(file.size, WALDEN.text.length, "The size");
    assertEqual(await readPart(2, 6), "went", "The part from 2 to 6");
    assertEqual(await readPart(14, 4096), "woods", "The part from 14 to beyond the end");
  }),
  filesCheck(
    "answers FILE_NOT_READ when a file has gone, and never rejects for that",
    async (bench) => {
      const [file] = await pick(bench, [WALDEN]);
      if (file === undefined) throw new Error("The picked file was not given.");
      await bench.loseFiles();
      assertFails(await file.read(0, 1), "FILE_NOT_READ");
    },
  ),
  filesCheck(
    "answers with no file when the file window is closed without a choice",
    async (bench) => {
      assertEqual(await describeFiles(await pick(bench, [])), [], "The answer");
      const next = await describeFiles(await pick(bench, [WALDEN]));
      assertEqual(next, [WALDEN], "The answer of the next call");
    },
  ),
  filesCheck(
    "answers a second call with no file while the file window is open, and the first with the choice",
    async ({ body, tap, choose }) => {
      const answers: Promise<readonly GivenFile[]>[] = [];
      const pickOne = (): void => void answers.push(body.pick({ several: false }));
      await tap(pickOne);
      await tap(pickOne);
      await choose([WALDEN]);
      const given = await Promise.all(
        answers.map(async (answer) =>
          describeFiles(await awaitSoon(answer, "The answer of one of the two calls")),
        ),
      );
      assertEqual(given, [[WALDEN], []], "The two answers");
    },
  ),
];
