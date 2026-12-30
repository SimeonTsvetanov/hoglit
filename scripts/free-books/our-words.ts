// The Bulgarian books under the names that a Bulgarian reader looks for. The libraries write them in Latin letters, or both.
import type { ToldBook } from "./choose.ts";

/** The title and the author, by what the library calls the book. */
export const OUR_WORDS: Readonly<Partial<Record<string, Pick<ToldBook, "title" | "author">>>> = {
  2790: { title: "Стихотворения", author: "Христо Ботев" },
  2890: { title: "Епопея на забравените", author: "Иван Вазов" },
  2894: { title: "Разкази", author: "Христо Ботев" },
  3433: { title: "Епически песни", author: "Пенчо П. Славейков" },
  4909: { title: "Олаф ван Гелдерн", author: "Пенчо П. Славейков" },
  reaper_0806_librivox: { title: "Жетварят", author: "Йордан Йовков" },
  "staroplaninski_legendi_eu_0812_librivox-1": {
    title: "Старопланински легенди",
    author: "Йордан Йовков",
  },
  epopeyanazabravenite_1608_librivox: { title: "Епопея на забравените", author: "Иван Вазов" },
  stihotvorenia_eu_0810_librivox: { title: "Стихотворения", author: "Мара Белчева" },
};
