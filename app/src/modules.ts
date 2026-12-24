// The build switch and the release switch, as two lists. Both stand outside the shell, which may not import a feature.
// Core modules are not listed: whoever needs a core rule imports it directly.
import type { ModuleId } from "@app/core/contracts";
import { platformFiles } from "@app/platform/files";
import { platformStorage } from "@app/platform/storage";
import { platformWindow } from "@app/platform/window";
import { featureHelp } from "./features/help/index.ts";
import { featureLibrary } from "./features/library/index.ts";
import { featureOnboarding } from "./features/onboarding/index.ts";
import { featureSettings } from "./features/settings/index.ts";
import { shellDaylight } from "./shell/daylight/index.ts";
import { shellEvents } from "./shell/events/index.ts";
import { shellLayers } from "./shell/layers/index.ts";
import { shellLook } from "./shell/look/index.ts";
import { shellMotion } from "./shell/motion/index.ts";
import { shellPanes } from "./shell/panes/index.ts";
import { shellRecorder } from "./shell/recorder/index.ts";
import { type AppModule, shellRegistry } from "./shell/registry/index.ts";
import { shellWords } from "./shell/words/index.ts";

/** The modules of this app. A module without a line here is not in the built files. */
export const MODULES: readonly AppModule[] = [
  platformFiles,
  platformStorage,
  platformWindow,
  shellDaylight,
  shellEvents,
  shellLayers,
  shellLook,
  shellMotion,
  shellPanes,
  shellRecorder,
  shellRegistry,
  shellWords,
  featureLibrary,
  featureOnboarding,
  featureSettings,
  // Last, against the alphabet: Settings shows the sections in this order, and what can be set comes before what is read.
  featureHelp,
];

/** The release switch: modules that ship but sleep. */
export const DORMANT: ReadonlySet<ModuleId> = new Set();
