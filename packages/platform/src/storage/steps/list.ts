// The storage steps of the app. A new step is one file, its saved copy and one line here;
// `pnpm new:piece storage-step <what-it-does>` drafts them.
import type { StorageStep } from "../step.ts";
import { personalSwitchStep } from "./001-personal-switch.ts";
import { languageStep } from "./002-language.ts";
import { firstRunStep } from "./003-first-run.ts";
import { booksStep } from "./004-books.ts";
import { factsStep } from "./005-facts.ts";
import { sessionsStep } from "./006-sessions.ts";
import { placesStep } from "./007-places.ts";
import { importStep } from "./008-import.ts";
import { earlierGrowthStep } from "./009-earlier-growth.ts";
import { unshownBookStep } from "./010-unshown-book.ts";
import { hintStep } from "./011-hint.ts";
import { readingSettingsStep } from "./012-reading-settings.ts";
import { companionNameStep } from "./013-companion-name.ts";
import { lookStep } from "./014-look.ts";
import { swappedPagesStep } from "./015-swapped-pages.ts";
import { recordingsStep } from "./016-recordings.ts";
import { firstRunPlaceStep } from "./017-first-run-step.ts";
import { ownFontsAndColoursStep } from "./020-own-fonts-and-colours.ts";
import { dailyGoalStep } from "./021-daily-goal.ts";
import { rewardsStep } from "./022-rewards.ts";
import { roomThingsStep } from "./023-room-things.ts";
import { openedFindsStep } from "./024-opened-finds.ts";
import { outfitStep } from "./025-outfit.ts";
import { notesStep } from "./026-notes.ts";
import { readingVoiceStep } from "./027-reading-voice.ts";
import { dictionariesAndWordsStep } from "./028-dictionaries-and-words.ts";
import { profileBooksStep } from "./029-profile-books.ts";
import { signedInStep } from "./030-signed-in.ts";
import { shipStep } from "./031-ship.ts";
import { recordingSoundStep } from "./032-recording-sound.ts";
import { addYearGoalStep } from "./033-add-year-goal.ts";
import { addOwnShelvesStep } from "./034-add-own-shelves.ts";
import { addReminderStep } from "./035-add-reminder.ts";

/** Every storage step, in the order of its number: a record passes through those after its own version. */
export const STORAGE_STEPS: readonly StorageStep[] = [
  personalSwitchStep,
  languageStep,
  firstRunStep,
  booksStep,
  factsStep,
  sessionsStep,
  placesStep,
  importStep,
  earlierGrowthStep,
  unshownBookStep,
  hintStep,
  readingSettingsStep,
  companionNameStep,
  lookStep,
  swappedPagesStep,
  recordingsStep,
  firstRunPlaceStep,
  ownFontsAndColoursStep,
  dailyGoalStep,
  rewardsStep,
  roomThingsStep,
  openedFindsStep,
  outfitStep,
  notesStep,
  readingVoiceStep,
  dictionariesAndWordsStep,
  profileBooksStep,
  signedInStep,
  shipStep,
  recordingSoundStep,
  addYearGoalStep,
  addOwnShelvesStep,
  addReminderStep,
];
