// What is new, version by version, in the words of a reader. This file is the only place to write it: a new version is one
// entry at the top, with a higher number, its day and a line for each thing that a reader notices, in every language. The
// number of the first entry is the version that the app shows, and a reader who comes from an older one is told once.
import type { AppLanguage } from "@app/core/contracts";

/** One version that readers got. */
export interface Version {
  /** Such as `0.4`: the second number grows with every version, the first with the launch. */
  readonly number: string;
  /** The day it came, YYYY-MM-DD. */
  readonly day: string;
  /** What a reader notices, one thing per line and at most five of them. */
  readonly news: Readonly<Record<AppLanguage, readonly string[]>>;
}

/** The version that runs. */
const CURRENT: Version = {
  number: "0.4",
  day: "2026-12-24",
  news: {
    en: [
      "Drag the line below the page to go anywhere in the book.",
      "Put Hoglit on the home screen from Settings or the menu.",
      "Long words in headings stay whole.",
      "Here you see which version you have and what is new in it.",
    ],
    bg: [
      "Плъзни линията под страницата и отиваш на всяко място в книгата.",
      "Сложи Hoglit на началния екран от Настройки или от менюто.",
      "Дългите думи в заглавията вече остават цели.",
      "Тук виждаш коя версия имаш и какво е новото в нея.",
    ],
  },
};

/** Every version worth telling of, the newest first. */
export const VERSIONS: readonly [Version, ...Version[]] = [
  CURRENT,
  {
    number: "0.3",
    day: "2026-12-24",
    news: {
      en: [
        "Listen to audiobooks in M4B and MP3, with chapters, speed and a sleep timer.",
        "Every cover on the shelf has the same shape.",
      ],
      bg: [
        "Слушай аудиокниги във формат M4B и MP3, с глави, скорост и таймер за сън.",
        "Всички корици на рафта са с една и съща форма.",
      ],
    },
  },
  {
    number: "0.2",
    day: "2026-12-24",
    news: {
      en: [
        "Two pages side by side on a wide screen.",
        "Choose how the app looks, and search your shelf.",
      ],
      bg: [
        "Две страници една до друга на широк екран.",
        "Избери как да изглежда приложението и търси в рафта си.",
      ],
    },
  },
];
