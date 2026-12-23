// Every rule of the structure check, in the order of the report. A rule that is not in this list does not run.
import {
  deepPaths,
  documentLength,
  fileNames,
  kits,
  layerForEveryFile,
  testCode,
} from "./file-rules.ts";
import { deadFiles, importCycles } from "./import-graph.ts";
import { hostFolders, layerBoundaries, packageDoors, readableImports } from "./import-rules.ts";
import { manifestForEveryModule } from "./manifest-rule.ts";
import { bodies, moduleDoors, needs, separateFeatures } from "./module-rules.ts";
import type { Rule } from "./rule.ts";

/** The rules: between layers, between modules, then about single files. */
export const RULES: readonly Rule[] = [
  layerBoundaries,
  layerForEveryFile,
  packageDoors,
  readableImports,
  importCycles,
  hostFolders,
  manifestForEveryModule,
  moduleDoors,
  separateFeatures,
  needs,
  bodies,
  kits,
  testCode,
  documentLength,
  deadFiles,
  deepPaths,
  fileNames,
];
