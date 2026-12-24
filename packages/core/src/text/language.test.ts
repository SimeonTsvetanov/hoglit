import { describe, expect, it } from "vitest";
import { isBulgarianTag, isBulgarianText, isWrongTag } from "./language.ts";

// The first two articles of the Universal Declaration of Human Rights, which is in the public domain.
const BULGARIAN =
  "Всички хора се раждат свободни и равни по достойнство и права. Те са надарени с разум и съвест и следва да се отнасят " +
  "помежду си в дух на братство. Всеки човек има право на всички права и свободи, провъзгласени в тази Декларация, без " +
  "никакви различия, основани на раса, цвят на кожата, пол, език, религия, политически или други възгледи.";
const RUSSIAN =
  "Все люди рождаются свободными и равными в своем достоинстве и правах. Они наделены разумом и совестью и должны поступать " +
  "в отношении друг друга в духе братства. Каждый человек должен обладать всеми правами и всеми свободами, " +
  "провозглашенными настоящей Декларацией, без какого бы то ни было различия. Подъезд, объявление, съезд.";
const SERBIAN =
  "Сва људска бића рађају се слободна и једнака у достојанству и правима. Она су обдарена разумом и свешћу и треба једни " +
  "према другима да поступају у духу братства. Свакоме су доступна сва права и слободе проглашене у овој Декларацији без " +
  "икаквих разлика у погледу расе, боје, пола, језика, вероисповести, политичког или другог мишљења.";
const UKRAINIAN =
  "Всі люди народжуються вільними і рівними у своїй гідності та правах. Вони наділені розумом і совістю і повинні діяти у " +
  "відношенні один до одного в дусі братерства. Кожна людина повинна мати всі права і всі свободи, проголошені цією " +
  "Декларацією, незалежно від раси, кольору шкіри, статі, мови, релігії, політичних або інших переконань.";
/** Before 1918 Russian wrote "ъ" at the end of most words, more often than Bulgarian has it. */
const OLD_RUSSIAN =
  "Въ началѣ іюля, въ чрезвычайно жаркое время, подъ вечеръ, одинъ молодой человѣкъ вышелъ изъ своей каморки, которую " +
  "нанималъ отъ жильцовъ въ С—мъ переулкѣ, на улицу и медленно, какъ бы въ нерѣшимости, отправился къ К—ну мосту. Онъ " +
  "благополучно избѣгнулъ встрѣчи съ своею хозяйкой на лѣстницѣ. Каморка его приходилась подъ самою кровлей высокаго дома.";
const ENGLISH =
  "It was the best of times, it was the worst of times, it was the age of wisdom. ".repeat(4);

describe("isBulgarianText", () => {
  it.each([
    ["Bulgarian", BULGARIAN, true],
    ["Bulgarian that quotes a Russian word", `${BULGARIAN} — Ты где?`, true],
    ["Russian", RUSSIAN, false],
    ["Russian from before 1918", OLD_RUSSIAN, false],
    ["Serbian", SERBIAN, false],
    ["Ukrainian", UKRAINIAN, false],
    ["English", ENGLISH, false],
    ["English with a Bulgarian sentence", ENGLISH + BULGARIAN.slice(0, 80), false],
    ["a title, which has too few letters", "Глава първа", undefined],
  ])("%s: %#", (_, text, answer) => {
    expect(isBulgarianText(text)).toBe(answer);
  });
});

describe("isWrongTag", () => {
  it.each([
    ["Здравей, свят", "en-US", true],
    ["Здравей, свят", "", true],
    ["Здравей, свят", "no language", true],
    ["Привет, мир", "ru", false],
    ["Zdravo, svete", "en", false],
  ])("of %s with the tag “%s”: %s", (text, tag, isWrong) => {
    expect(isWrongTag(text, tag)).toBe(isWrong);
  });
});

it("knows the tags of Bulgarian", () => {
  expect(["bg", "bg-BG", "BG", "bgc", "en", ""].map(isBulgarianTag)).toEqual(
    [true, true, true, false, false, false], // "bgc" is Haryanvi
  );
});
