// The manifest of this module.
import { defineModule } from "@app/core/contracts";
import type { Feature } from "../../shell/layers/index.ts";
import { profileWords } from "./words.ts";

/** Describes `feature.profile`. What talks to the server is loaded only for somebody who signs in. */
export const featureProfile = defineModule({
  id: "feature.profile",
  wave: 6,
  what: 'Sign in and never lose the hedgehog: name, level, items, room, statistics; new phone; "My data" as a file and delete',
  needs: [
    "core.library",
    "core.sync",
    "platform.files",
    "platform.identity",
    "platform.profile",
    "platform.storage",
    "shell.layers",
    "shell.look",
    "shell.words",
  ],
  switchedOff: {
    by: ["release"],
    readerNotices: "The hedgehog lives only on this phone and in the backup file",
  },
  emits: [],
  hears: {
    "session.ended": () => import("./when-to-catch-up.ts").then((file) => file.catchUpSoon),
    "session.removed": () => import("./when-to-catch-up.ts").then((file) => file.catchUpSoon),
    "book.removed": () => import("./when-to-catch-up.ts").then((file) => file.catchUpSoon),
    "reward.earned": () => import("./when-to-catch-up.ts").then((file) => file.catchUpSoon),
    "history.deleted": () => import("./when-to-catch-up.ts").then((file) => file.catchUpSoon),
    "companion.renamed": () => import("./when-to-catch-up.ts").then((file) => file.catchUpSoon),
  },
  slots: {
    "main.profile": () => import("./ui/profile-screen.tsx").then((file) => file.ProfileScreen),
    "alert.delete-profile": () =>
      import("./ui/delete-profile-alert.tsx").then((file) => file.DeleteProfileAlert),
    "first-run.sign-in": () => import("./ui/first-sign-in.tsx").then((file) => file.FirstSignIn),
    "first-run.small-print": () =>
      import("./ui/first-sign-in.tsx").then((file) => file.FirstSmallPrint),
    "shelf.news": () => import("./ui/shelf-news.tsx").then((file) => file.ShelfNews),
  },
  menu: { place: "profile", label: "menu.row", opens: "main.profile" },
  settings: {
    place: "profile",
    load: () => import("./ui/profile-section.tsx").then((file) => file.ProfileSection),
  },
  words: profileWords,
  publicWords: { sentence: "public.sentence", questions: [] },
} satisfies Feature);
