// Every rule of the structure check, in the order of the report. A rule that is not in this list does not run.
import { deepPaths, documentLength, fileNames, layerForEveryFile, testCode } from "./file-rules.ts";
import { deadFiles, importCycles } from "./import-graph.ts";
import { layerBoundaries, packageDoors, readableImports } from "./import-rules.ts";
import type { Rule } from "./rule.ts";

/** The rules, the ones that keep the layers apart first. */
export const RULES: readonly Rule[] = [
  layerBoundaries,
  layerForEveryFile,
  packageDoors,
  readableImports,
  importCycles,
  testCode,
  documentLength,
  deadFiles,
  deepPaths,
  fileNames,
];
