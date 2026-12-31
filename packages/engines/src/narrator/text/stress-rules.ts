// Which vowel of a word is stressed, as far as the words around it say it. What is left, the stress model decides (stress-model.ts).
import type { Lists } from "../lists.ts";
import type { Item, WordItem } from "./items.ts";
import { KNOWN_STRESSES } from "./known-stresses.ts";
import { countVowels } from "./rules.ts";

const listOf = (words: string): ReadonlySet<string> => new Set(words.split(/\s+/));

/** Words of one syllable that lean on their neighbour and are never stressed. */
const LEANING = listOf(
  `то ий и а но че да ще ли не бе ма де та пък се си ме те го я ги ни ви му им ми ти ѝ й съм е сме сте са в във с със на за
    от до по при без към през след под над пред у из щом`,
);

/** Before these "не" is stressed. */
const BEHIND_NE = listOf(
  `съм си е сме сте са само единствено толкова дотолкова много малко повече достатъчно прекалено съвсем напълно изцяло пълно
    особено точно просто чак така тук там сега днес вчера утре вече още винаги веднага отново често случайно лично силно
    направо далеч далече добре зле лошо всички всичко всеки всяка всяко един една едно едни друг друга друго други такъв
    такава такова такива някой някакъв нещо за на в във от с със по до при без към през след под над пред между срещу около
    заради според върху у че защото като както когато колкото където и аз той тя ние това този тази тези онзи онази онова
    онези мен мене теб тебе него нея нас вас тях`,
);

/** These have no stress, although they have two syllables. */
const NEVER_STRESSED = new Set(["според", "като", "ала"]);

/** Before these "те" means "they". */
const BEHIND_THEY = listOf("се са си го я ги му им ни ви ми ти ще не бяха били биха");
const COUNTS = listOf(
  `един една едно два две три четири пет шест седем осем девет десет единайсет дванайсет тринайсет четиринайсет петнайсет
    шестнайсет седемнайсет осемнайсет деветнайсет двайсет трийсет четирсет педесет шейсет седемдесет осемдесет деведесет сто
    двеста триста стотин хиляда хиляди няколко колко толкова`,
);
const COUNTS_BEFORE_NOUNS = new Set([
  ...[...COUNTS].filter((word) => !["един", "една", "едно", "колко", "толкова"].includes(word)),
  ...listOf(
    "двама трима четирима петима шестима двата двете трите четирите петте шестте седемте осемте деветте десетте",
  ),
]);

/** Behind a number they are counted, "пет часа", and else they have the article. */
const COUNTED_OR_ARTICLE = listOf(
  `бега беса бика бита брега века вида вика вира вкуса врага вълка върха глада гласа глъча гнева гнета града греха грима
    гърба гърка гърма деня дзена дима дола дома дроба духа дъба дъжда дълга дъха ека звука звъна зида зоосвета зъба класа
    кръга леда лова лъва лъха лъча меда меха мига мира мраза мъжа мъха носа плата плача плета плода полугласа полуденя
    полукръга праха радиочаса реда ръба света сина слуха смеха снега срама стиха страха студа съда съня тила тима типа тора
    труда трудоденя трудочаса трупа търга ума хлада цвета цвика часа чина човекоденя човекочаса чука шума яда`,
);
const COUNTED_STEMS = new Set(
  [...COUNTED_OR_ARTICLE].filter((word) => countVowels(word) === 2 && word !== "часа"),
);
const LETTERS = listOf(
  "а бе ве ге де е же зе и й ка ле ме не о пе ре се те у фе ха це че ше ще ъ ю я",
);
const SHORT_WORDS = listOf("се си ме те го я ги ни ви му им ми ти не");

/** Returns the word so many words on, when nothing but a space stands between. */
export function neighbour(items: readonly Item[], at: number, step: 1 | -1): WordItem | undefined {
  const between = items[at + step];
  const word = items[at + 2 * step];
  const isBeside = between?.kind === "sign" && between.text === " " && word?.kind === "word";
  return isBeside ? word : undefined;
}

/** Whether a word is the prefix of the next one: "по-добре". */
function isPrefix(items: readonly Item[], at: number): boolean {
  const sign = items[at + 1];
  return sign?.kind === "sign" && sign.text === "-" && items[at + 2]?.kind === "word";
}

/** Whether "не" is stressed, as in "не съм". */
function isNeStressed(items: readonly Item[], at: number): boolean {
  const next = neighbour(items, at, 1);
  if (next === undefined) return false;
  if (next.isMarked && next.vowelCount === 1) return false;
  const isLetter = next.word === "и" || next.word === "у";
  if (isLetter && LETTERS.has(neighbour(items, at + 2, 1)?.word ?? "")) return false;
  return BEHIND_NE.has(next.word) || (/^(?:по|най)$/.test(next.word) && isPrefix(items, at + 2));
}

/** Whether a word is a letter of capitals that are spelled, as in "ТВ": the last of them has a mark. */
function isSpelled(items: readonly Item[], at: number): boolean {
  const next = neighbour(items, at, 1);
  if (next === undefined || !LETTERS.has(next.word)) return false;
  return next.isMarked || isSpelled(items, at + 2);
}

function isShortStressed(items: readonly Item[], at: number, { word }: WordItem): boolean {
  const next = neighbour(items, at, 1)?.word;
  if (word === "по" || word === "най") return isPrefix(items, at);
  if (word === "не") return isNeStressed(items, at);
  if (next === undefined) return false;
  if (word === "след") return next === "като";
  if (word === "те") return BEHIND_THEY.has(next) && !isSpelled(items, at);
  return false;
}

/** Words of one syllable: most are stressed. */
function stressShort(items: readonly Item[], at: number, item: WordItem): readonly number[] {
  const { word, marked } = item;
  if (marked !== undefined) return marked;
  return !LEANING.has(word) || isShortStressed(items, at, item) ? [0] : [];
}

/** Words of several syllables: only where the neighbours or the endings say it. */
function stressLong(
  items: readonly Item[],
  at: number,
  item: WordItem,
  lists: Lists,
): readonly number[] | undefined {
  const { word, vowelCount, marked } = item;
  if (marked !== undefined) return marked;
  if (NEVER_STRESSED.has(word)) return [];
  const isFeminine =
    /[^аеиоуъюяѝѐ]та$/.test(word) && !word.endsWith("раста") && lists.endsInSchwa.has(word);
  if (isFeminine) return [vowelCount - 1];
  const isCounted = COUNTS_BEFORE_NOUNS.has(neighbour(items, at, -1)?.word ?? "");
  if (isCounted && COUNTED_STEMS.has(word)) return [0];
  if (!isCounted && word === "сина") return [vowelCount - 1];
  const known = KNOWN_STRESSES.get(word);
  return known === undefined ? undefined : [known];
}

/** Gives every word the stresses that can be known without the model. */
export function stressByRules(items: readonly Item[], lists: Lists): void {
  for (const [at, item] of items.entries()) {
    if (item.kind !== "word") continue;
    item.stresses =
      item.vowelCount > 1 ? stressLong(items, at, item, lists) : stressShort(items, at, item);
  }
}

/** Adds the lesser stresses to the main one of a long word, when the list has the word with that main one. */
export function addLesserStresses({ word, stresses }: WordItem, lists: Lists): readonly number[] {
  if (stresses?.length !== 1) return stresses ?? [];
  const readings = lists.severalStresses.get(word) ?? [];
  return readings.find((reading) => reading.at(-1) === stresses[0]) ?? stresses;
}

/** Whether the last "а" or "я" of a word is said as "ъ", as in "часа" and "чета". */
export function endsInSchwa(
  items: readonly Item[],
  at: number,
  item: WordItem,
  lists: Lists,
): boolean {
  const { word, vowelCount, stresses = [] } = item;
  if (vowelCount > 1 && !stresses.includes(vowelCount - 1)) return false;
  const isCounted =
    COUNTED_OR_ARTICLE.has(word) && COUNTS.has(neighbour(items, at, -1)?.word ?? "");
  if (lists.endsInSchwa.has(word) && !isCounted) return true;
  return lists.endsInSchwaBehindDa.has(word) && isBehindDa(items, at);
}

/** Whether "ще" or "да" stands before a word, with at most three short words between. */
function isBehindDa(items: readonly Item[], at: number): boolean {
  for (let back = 0; back < 4; back += 1) {
    const before = neighbour(items, at - 2 * back, -1)?.word ?? "";
    if (before === "ще" || before === "да") return true;
    if (!SHORT_WORDS.has(before)) return false;
  }
  return false;
}
