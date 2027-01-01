// The page that compares the app with others, in Bulgarian.
import type { CompareTexts } from "./texts.ts";

const SILENT = "не пише";

/** The texts of the page in Bulgarian. */
export const COMPARE_BG: CompareTexts = {
  title: "{name} или ReadEra, Moon+, Kindle: сравнение",
  description:
    "Честно сравнение на {name} с ReadEra, Moon+ Reader, Smart AudioBook Player и Kindle: файлове, аудиокниги, реклами, цена. И кога друг е по-добър избор.",
  heading: "С кого се сравняваме",
  lead: "{name} отваря и книгите, и аудиокнигите ти, и от двете расте един таралеж. Повечето други приложения са за едното: или за четене, или за слушане.",
  source:
    "На {readOn} прочетохме страниците им в Google Play и всичко за тях е оттам. Където страницата мълчи, пишем „не пише“.",
  homeHeading: "С кого се сравняваме",
  homeLead: "Четири големи приложения и {name}, ред по ред.",
  more: "Виж цялото сравнение",
  feature: "Какво",
  yes: "Да",
  silent: SILENT,
  rows: {
    ownBooks: "Твоите книги",
    ownAudio: "Твоите аудиофайлове",
    comics: "Комикси CBZ и CBR",
    companion: "Герой, който расте",
    ads: "Реклами",
    price: "Цена",
    where: "Къде",
    installs: "Изтегляния в Google Play",
  },
  ours: {
    ownBooks: "Да, {bookFormats} вида",
    ownAudio: "Да, {audioFormats} вида",
    comics: "Да",
    companion: "Да, от четене и от слушане",
    ads: "Няма",
    price: "Безплатно",
    where: "Браузър на телефон, таблет и компютър; Android скоро",
    installs: "Още не е там",
  },
  others: {
    readera: {
      ownBooks: "Да, 12 вида",
      ownAudio: SILENT,
      comics: SILENT,
      companion: SILENT,
      ads: "Няма",
      price: "Безплатно",
      where: "Android",
      installs: "над 50 милиона",
    },
    moon: {
      ownBooks: "Да, над 15 вида",
      ownAudio: "само в книга EPUB3",
      comics: "Да",
      companion: SILENT,
      ads: "Има; няма в платената Pro",
      price: "Безплатно; Pro се плаща",
      where: "Android",
      installs: "над 10 милиона",
    },
    smart: {
      ownBooks: "Не, само за слушане",
      ownAudio: "Да",
      comics: SILENT,
      companion: SILENT,
      ads: "Няма",
      price: "30 дни пълна версия, после основна или еднократно плащане",
      where: "Android",
      installs: "над 5 милиона",
    },
    kindle: {
      ownBooks: "Да, „документи и PDF“",
      ownAudio: "Не пише; аудиокнигите са от Audible",
      comics: "Комикси от магазина",
      companion: SILENT,
      ads: "Отбелязано е, че има",
      price: "Безплатно; книгите се купуват",
      where: "Телефон, таблет и четец Kindle",
      installs: "над 100 милиона",
    },
  },
  betterHeading: "Кога друг е по-добър избор",
  betterLead: "Не сме най-доброто за всеки. Ето кога бихме ти казали да вземеш друго.",
  better: {
    readera:
      "Вземи ReadEra, ако четеш DJVU или CHM, които {name} не отваря, и искаш приложение от Google Play още днес.",
    moon: "Вземи Moon+ Reader, ако искаш десетки настройки за жестове и бутони или четеш DJVU и CHM.",
    smart:
      "Вземи Smart AudioBook Player, ако само слушаш и пускаш книгата на колона през Chromecast.",
    kindle:
      "Вземи Kindle, ако купуваш книги от Amazon: защитените от копиране {name} не отваря. А с аудиокнига от Audible там минаваш от четене към слушане на същото място.",
  },
  petsHeading: "А другите с домашен любимец?",
  petsLead: "И те са хубави. Ето с какво се различават според собствените си страници.",
  pets: {
    readix:
      "Осем героя, рафт с гръбчета и записване на хартиени книги, за EPUB, FB2, PDF, MOBI, AZW3, CBZ, DOCX и TXT. Страницата му не споменава аудиокниги.",
    meow: "Бяло котенце, над 75 000 книги от Project Gutenberg и твоите EPUB и PDF. Има реклами, които платената версия маха.",
    epup: "Единайсет героя с умения, къща и остров, за EPUB и PDF. Страницата му не споменава аудиокниги.",
    crit: "Дракон, който расте от слушане. Отваря твоите MP3, M4B, FLAC и WAV. Страницата му не споменава четене на книги.",
  },
  oursHeading: "Какво има {name}",
  oursList: [
    "Книги, комикси, документи и аудиокниги на един рафт: {formatCount} вида файлове.",
    "Таралеж, който расте и от четене, и от слушане, и от време с хартиена книга.",
    "{voices} български гласа, които четат без интернет.",
    "Конвертор, който работи на твоето устройство.",
    "Отваря се направо в браузъра, без инсталиране и без регистрация.",
    "Български от първия ден.",
  ],
};
