// The page that compares the app with others, in Bulgarian.
import type { CompareTexts } from "./texts.ts";

const SILENT = "не пише";

/** The texts of the page in Bulgarian. */
export const COMPARE_BG: CompareTexts = {
  title: "{name} или ReadEra, Moon+, Kindle: сравнение",
  description:
    "{name} до ReadEra, Moon+ Reader, Smart AudioBook Player и Kindle: {formatCount} вида файлове, книги и аудиокниги заедно, български гласове, без реклами.",
  heading: "Защо {name}",
  lead: "Едно приложение вместо две. {name} отваря и книгите, и аудиокнигите ти, {formatCount} вида файлове, без реклами и без пари. И от двете расте един таралеж.",
  source:
    "На {readOn} прочетохме страниците им в Google Play и всичко за тях е оттам. Където страницата мълчи, пишем „не пише“.",
  homeHeading: "Защо {name}",
  homeLead: "До четири големи приложения, ред по ред.",
  more: "Виж цялото сравнение",
  feature: "Какво",
  yes: "Да",
  silent: SILENT,
  rows: {
    formats: "Видове файлове",
    ownAudio: "Твоите аудиокниги",
    companion: "Герой, който расте",
    voices: "Свои български гласове без интернет",
    converter: "Конвертор на книги",
    where: "Къде",
    ads: "Реклами",
    price: "Цена",
  },
  ours: {
    formats: "{formatCount}: книги, комикси, документи и аудио",
    ownAudio: "Да, {audioFormats} вида",
    companion: "Да, от четене и от слушане",
    voices: "Да, {voices}",
    converter: "Да, на твоето устройство",
    where: "Направо в браузъра: телефон, таблет и компютър",
    ads: "Няма",
    price: "Безплатно",
  },
  others: {
    readera: {
      formats: "12",
      ownAudio: SILENT,
      companion: SILENT,
      voices: SILENT,
      converter: SILENT,
      where: "Android",
      ads: "Няма",
      price: "Безплатно",
    },
    moon: {
      formats: "21",
      ownAudio: "само в книга EPUB3",
      companion: SILENT,
      voices: SILENT,
      converter: SILENT,
      where: "Android",
      ads: "Има; няма в платената Pro",
      price: "Безплатно; Pro се плаща",
    },
    smart: {
      formats: "Само аудио",
      ownAudio: "Да",
      companion: SILENT,
      voices: SILENT,
      converter: SILENT,
      where: "Android",
      ads: "Няма",
      price: "30 дни пълна версия, после основна или еднократно плащане",
    },
    kindle: {
      formats: "„документи и PDF“",
      ownAudio: "Не пише; аудиокнигите са от Audible",
      companion: SILENT,
      voices: SILENT,
      converter: SILENT,
      where: "Телефон, таблет и четец Kindle",
      ads: "Отбелязано е, че има",
      price: "Безплатно; книгите се купуват",
    },
  },
  insteadHeading: "Какво получаваш в повече",
  instead: {
    readera:
      "ReadEra е за четене. В {name} до книгите стоят и аудиокнигите, и комиксите ти, {voices} гласа ти четат на български без интернет, и всичко се отваря и на компютъра.",
    moon: "В Moon+ Reader рекламите ги няма чак в платената версия. В {name} няма реклами за никого, а твоите MP3 и M4B вървят като истински аудиокниги, с глави и таймер за сън.",
    smart:
      "Smart AudioBook Player е само за слушане. {name} пуска същите файлове, а на същия рафт са и книгите, комиксите и документите ти.",
    kindle:
      "В Kindle купуваш книги и аудиокниги от Amazon. {name} е за файловете, които вече са твои, и ги оставя на твоето устройство.",
  },
  petsHeading: "А другите с домашен любимец?",
  petsLead: "При тях героят расте или от четене, или от слушане. Бодли расте и от двете.",
  pets: {
    readix: "Героят расте от четене. Страницата му не споменава аудиокниги.",
    meow: "Котенце за твоите EPUB и PDF, с реклами, които маха платената версия. {name} отваря {formatCount} вида файлове, без реклами.",
    epup: "Герои за EPUB и PDF. Страницата му не споменава аудиокниги.",
    crit: "Героят расте от слушане. Страницата му не споменава четене на книги.",
  },
  oursHeading: "Всичко това е в {name}",
  oursList: [
    "Книги, комикси, документи и аудиокниги на един рафт: {formatCount} вида файлове.",
    "Таралеж, който расте и от четене, и от слушане, и от време с хартиена книга.",
    "{voices} български гласа, които четат без интернет.",
    "{freeBooks} безплатни книги и аудиокниги за взимане.",
    "Конвертор, който работи на твоето устройство.",
    "Отваря се направо в браузъра, без инсталиране и без регистрация.",
    "Български от първия ден.",
  ],
};
