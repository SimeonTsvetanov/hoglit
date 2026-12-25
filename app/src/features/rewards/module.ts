// The manifest of this module.
import { defineModule } from "@app/core/contracts";
import type { Feature } from "../../shell/layers/index.ts";
import { rewardsWords } from "./words.ts";

/** Describes `feature.rewards`. */
export const featureRewards = defineModule({
  id: "feature.rewards",
  wave: 4,
  what: "The cabinet with the 100 rewards and the seals of the years; says once when a new one was earned",
  needs: [
    "core.metrics",
    "core.rewards",
    "core.sessions",
    "platform.storage",
    "shell.daylight",
    "shell.emblems",
    "shell.layers",
    "shell.look",
    "shell.recorder",
    "shell.words",
  ],
  switchedOff: { by: ["release"], readerNotices: "No rewards; the hedgehog still grows" },
  emits: ["reward.earned"],
  hears: {
    "session.ended": () => import("./keep-earned.ts").then((file) => file.lookForRewards),
  },
  slots: {
    "main.rewards": () => import("./ui/rewards-screen.tsx").then((file) => file.RewardsScreen),
    "sheet.reward": () => import("./ui/reward-sheet.tsx").then((file) => file.RewardSheet),
    "shelf.news": () => import("./ui/shelf-news.tsx").then((file) => file.ShelfNews),
  },
  menu: { place: "rewards", label: "title", opens: "main.rewards" },
  words: rewardsWords,
  publicWords: { sentence: "public.sentence", questions: [] },
} satisfies Feature);
