// The manifest of this module.
import { defineModule } from "@app/core/contracts";
import type { Feature } from "../../shell/layers/index.ts";
import { companionWords } from "./words.ts";

/** Describes `feature.companion`. */
export const featureCompanion = defineModule({
  id: "feature.companion",
  wave: 4,
  what: "The hedgehog on its boat, its name, its level, its growth trail and the numbers of the reader; its ship, which grows with the levels from one cabin to nine, with the gifts, the furniture from the sea and the rewards, which the reader arranges, the finds from the sea, the wardrobe with the clothes that finished books bring, the guests at its window, and how it brings a new book, opens one, starts a recording and puts them back; what the widget of an Android phone shows, and the picture that a reader can share",
  needs: [
    "core.companion",
    "core.library",
    "core.metrics",
    "core.rewards",
    "core.sessions",
    "engine.player",
    "platform.files",
    "platform.storage",
    "shell.daylight",
    "shell.emblems",
    "shell.import",
    "shell.layers",
    "shell.look",
    "shell.motion",
    "shell.recorder",
    "shell.words",
  ],
  switchedOff: { by: ["release"], readerNotices: "No hedgehog anywhere; reading is unchanged" },
  emits: ["companion.renamed"],
  hears: {
    "session.ended": () => import("./ship/voyage.ts").then((file) => file.hearSession),
    "session.removed": () => import("./tell-companions.ts").then((file) => file.tellCompanions),
    "book.finished": () => import("./hear-finished.ts").then((file) => file.hearFinished),
    "reward.earned": () => import("./tell-companions.ts").then((file) => file.tellCompanions),
  },
  slots: {
    "first-run.name": () => import("./ui/first-hello.tsx").then((file) => file.FirstHello),
    "first-run.picture": () => import("./ui/first-hello.tsx").then((file) => file.FirstPicture),
    "companion.home": () =>
      import("./ui/companion-screen.tsx").then((file) => file.CompanionScreen),
    "main.growth": () => import("./trail/index.ts").then((file) => file.GrowthScreen),
    "stats.companion": () => import("./trail/index.ts").then((file) => file.Afloat),
    "shelf.companion": () => import("./ui/hero.tsx").then((file) => file.ShelfHero),
    "menu.companion": () => import("./ui/hero.tsx").then((file) => file.MenuHero),
    "companion.finds": () => import("./finds/finds-screen.tsx").then((file) => file.FindsScreen),
    "sheet.wardrobe": () =>
      import("./wardrobe/wardrobe-sheet.tsx").then((file) => file.WardrobeSheet),
    "sheet.card": () => import("./card/card-sheet.tsx").then((file) => file.CardSheet),
    "sheet.year": () => import("./card/year-sheet.tsx").then((file) => file.YearSheet),
    "sheet.by-hand": () => import("./by-hand/by-hand-sheet.tsx").then((file) => file.ByHandSheet),
    "sheet.guests": () => import("./guests/guest-book.tsx").then((file) => file.GuestBook),
    "sheet.finds": () => import("./finds/finds-sheet.tsx").then((file) => file.FindsSheet),
    "alert.bringing": () =>
      import("./bringing/bringing-window.tsx").then((file) => file.BringingWindow),
    "shelf.bringing": () =>
      import("./bringing/bringing-button.tsx").then((file) => file.BringingButton),
    "app.seeker": () => import("./seeking/seeker.tsx").then((file) => file.SeekingHedgehog),
    "app.work": () => import("./bringing/bringing-at-work.tsx").then((file) => file.BringingAtWork),
    "app.monocle": () => import("./monocle/monocle.tsx").then((file) => file.LookingHedgehog),
    "app.widget": () => import("./widget/follow-widget.ts").then((file) => file.followWidget),
    "companion.room": () => import("./entering/room-door.tsx").then((file) => file.RoomDoor),
    "main.tour": () => import("./tour/tour-screen.tsx").then((file) => file.TourScreen),
  },
  settings: {
    place: "goal",
    load: () => import("./ui/goal-section.tsx").then((file) => file.GoalSection),
  },
  menu: [
    { place: "room", label: "room.title", opens: "companion.room" },
    { place: "growth", label: "screen.title", opens: "companion.home" },
  ],
  words: companionWords,
  publicWords: { sentence: "public.sentence", questions: [] },
} satisfies Feature);
