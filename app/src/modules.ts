// The build switch: the list of modules. It stands outside the shell, which may not import a feature. The release switch is
// the list in dormant.ts.
// Core modules are not listed: whoever needs a core rule imports it directly.
import { engineAudiofile } from "@app/engines/audiofile";
import { engineBackup } from "@app/engines/backup";
import { engineBooks } from "@app/engines/books";
import { engineChm } from "@app/engines/chm";
import { engineDjvu } from "@app/engines/djvu";
import { engineComic } from "@app/engines/comic";
import { engineConvert } from "@app/engines/convert";
import { engineDictionary } from "@app/engines/dictionary";
import { engineEpub } from "@app/engines/epub";
import { engineFb2 } from "@app/engines/fb2";
import { engineFixed } from "@app/engines/fixed";
import { engineMobi } from "@app/engines/mobi";
import { enginePdf } from "@app/engines/pdf";
import { engineMarks } from "@app/engines/marks";
import { engineNarrator } from "@app/engines/narrator";
import { engineOffice } from "@app/engines/office";
import { enginePages } from "@app/engines/pages";
import { enginePlain } from "@app/engines/plain";
import { enginePlayer } from "@app/engines/player";
import { engineSpeech } from "@app/engines/speech";
import { platformFiles } from "@app/platform/files";
import { platformIdentity } from "@app/platform/identity";
import { platformKeys } from "@app/platform/keys";
import { platformMedia } from "@app/platform/media";
import { platformNet } from "@app/platform/net";
import { platformProfile } from "@app/platform/profile";
import { platformReminder } from "@app/platform/reminder";
import { platformStorage } from "@app/platform/storage";
import { platformVoice } from "@app/platform/voice";
import { platformWindow } from "@app/platform/window";
import { featureAbout } from "./features/about/index.ts";
import { featureBackup } from "./features/backup/index.ts";
import { featureCompanion } from "./features/companion/index.ts";
import { featureCatalogues } from "./features/catalogues/index.ts";
import { featureConverter } from "./features/converter/index.ts";
import { featureHelp } from "./features/help/index.ts";
import { featureLibrary } from "./features/library/index.ts";
import { featureLookup } from "./features/lookup/index.ts";
import { featureNotes } from "./features/notes/index.ts";
import { featureNowbar } from "./features/nowbar/index.ts";
import { featureOnboarding } from "./features/onboarding/index.ts";
import { featurePlayer } from "./features/player/index.ts";
import { featureProfile } from "./features/profile/index.ts";
import { featureReadaloud } from "./features/readaloud/index.ts";
import { featureReader } from "./features/reader/index.ts";
import { featureReminder } from "./features/reminder/index.ts";
import { featureRewards } from "./features/rewards/index.ts";
import { featureSearch } from "./features/search/index.ts";
import { featureSettings } from "./features/settings/index.ts";
import { featureStats } from "./features/stats/index.ts";
import { shellDaylight } from "./shell/daylight/index.ts";
import { shellEmblems } from "./shell/emblems/index.ts";
import { shellEvents } from "./shell/events/index.ts";
import { shellImport } from "./shell/import/index.ts";
import { shellLayers } from "./shell/layers/index.ts";
import { shellLook } from "./shell/look/index.ts";
import { shellMotion } from "./shell/motion/index.ts";
import { shellPanes } from "./shell/panes/index.ts";
import { shellReading } from "./shell/reading/index.ts";
import { shellRecorder } from "./shell/recorder/index.ts";
import { type AppModule, shellRegistry } from "./shell/registry/index.ts";
import { shellSound } from "./shell/sound/index.ts";
import { shellWords } from "./shell/words/index.ts";

/** The modules of this app. A module without a line here is not in the built files. */
export const MODULES: readonly AppModule[] = [
  platformFiles,
  platformIdentity,
  platformKeys,
  platformMedia,
  platformNet,
  platformProfile,
  platformReminder,
  platformStorage,
  platformVoice,
  platformWindow,
  engineAudiofile,
  engineBackup,
  engineBooks,
  engineChm,
  engineDjvu,
  engineComic,
  engineConvert,
  engineDictionary,
  engineEpub,
  engineFb2,
  engineFixed,
  engineMobi,
  enginePdf,
  engineMarks,
  engineNarrator,
  engineOffice,
  enginePages,
  enginePlain,
  enginePlayer,
  engineSpeech,
  shellDaylight,
  shellEmblems,
  shellEvents,
  shellImport,
  shellLayers,
  shellLook,
  shellMotion,
  shellPanes,
  shellReading,
  shellRecorder,
  shellRegistry,
  shellSound,
  shellWords,
  featureAbout,
  featureBackup,
  featureCompanion,
  featureCatalogues,
  featureConverter,
  featureHelp,
  featureLibrary,
  featureLookup,
  featureNotes,
  featureNowbar,
  featureOnboarding,
  featurePlayer,
  featureProfile,
  featureReadaloud,
  featureReader,
  featureReminder,
  featureRewards,
  featureSearch,
  featureSettings,
  featureStats,
];
