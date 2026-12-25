// What is new, version by version, in the words of a reader. This file is the only place to write it: a new version is one
// entry at the top, with its day and a line for each thing that a reader notices, in every language. Its number stands in
// newest-version.ts, and the entry before it gets its own number as text.
import type { AppLanguage } from "@app/core/contracts";
import { NEWEST_VERSION } from "./newest-version.ts";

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
  number: NEWEST_VERSION,
  day: "2026-12-25",
  news: {
    en: [
      "Tap a reward or a gift in the room, and it says what it is and how you came by it. It stays where it is.",
      "“Move” takes it to another place, and “Put away” lays it into the chest. It stays yours.",
      "There is room for more side by side: on the walls, on the bookcase and on the floor.",
      "Tap a wall, and a + marks each free place for something from the chest.",
    ],
    bg: [
      "Докосни награда или подарък в стаята, за да видиш какво е и откъде го имаш. Стои си на мястото.",
      "„Премести“ го слага другаде, а „Прибери“ го връща в сандъка. Остава си твое.",
      "Има място за повече неща едно до друго: по стените, върху библиотеката и на пода.",
      "Докосни стена и + ще покаже всяко свободно място за нещо от сандъка.",
    ],
  },
};

/** Every version worth telling of, the newest first. */
export const VERSIONS: readonly [Version, ...Version[]] = [
  CURRENT,
  {
    number: "0.16",
    day: "2026-12-25",
    news: {
      en: [
        "Search in the book: the three dots above the page, then “Search in the book”. You see every place with the words around it, and a tap leads there.",
        "Back returns to the page where you were, and the list waits for you until you close the book.",
        "A note or a place that you tap opens with its whole sentence.",
        "Highlights stay on their words when the page is laid out anew, in larger letters or another window.",
      ],
      bg: [
        "Търсене в книгата: трите точки над страницата, после „Търсене в книгата“. Виждаш всяко място с думите около него, а с едно докосване отиваш там.",
        "„Назад“ връща на страницата, където беше, а списъкът те чака, докато затвориш книгата.",
        "Бележка или място, което докоснеш, се отваря с цялото изречение.",
        "Подчертаното остава на думите си, когато страницата се подреди наново – с по-големи букви или в друг прозорец.",
      ],
    },
  },
  {
    number: "0.15",
    day: "2026-12-25",
    news: {
      en: [
        "Mark words in a book: hold your finger on one, choose one of four colours, or write a note to it.",
        "The ribbon above the page is a bookmark.",
        "“Notes” in the menu has everything that you marked, book by book, and saves it as a file.",
        "The three dots above the page lead to the notes, the contents and the book.",
        "The look that you choose stays also when you close the app right after it.",
      ],
      bg: [
        "Подчертавай в книгата: задръж пръст върху дума и избери един от четири цвята или напиши бележка към нея.",
        "Лентичката над страницата е отметка.",
        "„Бележки“ в менюто събира всичко отбелязано, книга по книга, и го записва във файл.",
        "Трите точки над страницата водят към бележките, съдържанието и книгата.",
        "Избраният вид остава и когато затвориш приложението веднага след избора.",
      ],
    },
  },
  {
    number: "0.14",
    day: "2026-12-25",
    news: {
      en: [
        "Your hedgehog has guests: with every fifth step an animal out of an old book leans on the window sill and stays until your next step.",
        "There are 12 of them, from the White Rabbit to the Cowardly Lion. The guest book, behind the window, keeps who has been here.",
        "Outside the window there is snow in winter, blossom in spring, cherries in summer and falling leaves in autumn.",
      ],
      bg: [
        "Таралежът ти има гости: с всяка пета стъпка на прозореца се обляга животно от стара книга и остава до следващата ти стъпка.",
        "Те са 12, от Белия заек до Страхливия лъв. Книгата за гости е зад прозореца и пази кой е идвал.",
        "Навън през зимата има сняг, през пролетта цветове, през лятото череши, а през есента падат листа.",
      ],
    },
  },
  {
    number: "0.13",
    day: "2026-12-25",
    news: {
      en: [
        "Your rewards can hang in the room. Open one that you have earned and tap “Hang it in the room”.",
        "A medal hangs on a wall or leans on a shelf, and changes places with whatever is there.",
        "In the chest of the room, medals and gifts lie in a row of their own.",
      ],
      bg: [
        "Наградите ти могат да висят в стаята. Отвори една, която си спечелил, и докосни „Закачи в стаята“.",
        "Медалът виси на стената или стои на рафта и си сменя мястото с това, което е там.",
        "В сандъка на стаята медалите и подаръците са на отделни редове.",
      ],
    },
  },
  {
    number: "0.12",
    day: "2026-12-25",
    news: {
      en: [
        "Pages turn from the side all the way through a book. After its first part they used to rise from below.",
        "Every book you finish brings your hedgehog something to wear: 24 pieces, from a red scarf to a crown.",
        "The wardrobe is under the bed in its room. A tap dresses it at once, and it wears the same on the boat and in the menu.",
        "You see which book brings what, so there is always something to look forward to.",
        "The jar with the finds stands where it is always in sight, also on a small phone.",
      ],
      bg: [
        "Страниците се прелистват настрани в цялата книга. След първата ѝ част изскачаха отдолу.",
        "Всяка дочетена книга носи на таралежа дреха: 24 са, от червен шал до корона.",
        "Гардеробът е под леглото в стаята му. С едно докосване я облича и я носи и на лодката, и в менюто.",
        "Вижда се коя книга какво носи, така че винаги има какво да чакаш.",
        "Бурканът с находките вече се вижда цял, и на малък телефон.",
      ],
    },
  },
  {
    number: "0.11",
    day: "2026-12-25",
    news: {
      en: [
        "With every step, a day with twenty minutes of reading, the boat brings a find from the sea. Tap the shell on the boat to see what it is.",
        "42 finds to discover: from the beach, a rare one every seventh step, and every thirtieth a treasure out of a known book.",
        "They gather in a jar in the room. What your steps so far have earned is already waiting.",
      ],
      bg: [
        "С всяка стъпка, тоест ден с двадесет минути четене, лодката носи находка от морето. Докосни мидата на лодката, за да видиш каква е.",
        "42 находки за откриване: от плажа, рядка на всяка седма стъпка, а на всяка тридесета – съкровище от позната книга.",
        "Събират се в буркан в стаята. Спечеленото от стъпките ти досега вече чака.",
      ],
    },
  },
  {
    number: "0.10",
    day: "2026-12-25",
    news: {
      en: [
        "Every level brings a gift for the room: 50 of them, from a red mug to a lamp full of stars. What the levels so far have earned is waiting.",
        "Arrange the room as you like. Tap a thing, then a shining place; what you do not want to see lies in the chest.",
        "The growth trail names the next gifts, so you always know what comes.",
        "Your hedgehog changes sooner: at levels 8, 16, 30 and 55.",
        "A shelf hangs where the board of the year was. The finished books of the year are behind the calendar.",
      ],
      bg: [
        "Всяко ниво носи подарък за стаята: 50 са, от червена чаша до лампа със звезди. Спечеленото досега вече чака.",
        "Подреди стаята, както искаш. Докосни нещо, после светещо място; каквото не искаш да се вижда, стои в сандъка.",
        "Пътят на растежа казва кои са следващите подаръци, за да знаеш какво идва.",
        "Таралежът се променя по-рано: на нива 8, 16, 30 и 55.",
        "На мястото на таблото на годината има полица. Дочетените книги през годината са зад календара.",
      ],
    },
  },
  {
    number: "0.9",
    day: "2026-12-25",
    news: {
      en: [
        "Your hedgehog grows by days: twenty minutes with a book are one step. Shorter days are added up, and no level is lost.",
        "A footprint on the bar shows where today's step is made.",
        "A lighthouse stands in the room. It gets a floor for every step of the month, and shines once today's is made.",
      ],
      bg: [
        "Таралежът вече расте с дните: двадесет минути с книга са една стъпка. По-късите дни се събират, а нивото не пада.",
        "Стъпчица на лентата показва кога е направена днешната стъпка.",
        "В стаята има фар. Вдига се с етаж за всяка стъпка през месеца и светва, щом днешната е направена.",
      ],
    },
  },
  {
    number: "0.8",
    day: "2026-12-25",
    news: {
      en: [
        "100 rewards for real reading, from the first page to ten years together. You find them in the menu, under Rewards.",
        "What you have read before counts too: open the cabinet and see what is yours already.",
        "Five hours with books on one day earn a medal. Only pages that you turn and sound that plays count.",
        "Every year has its own seal: bronze, silver or gold, by your days with a book.",
      ],
      bg: [
        "100 награди за истинско четене, от първата страница до десет години заедно. Те са в менюто, под „Награди“.",
        "Брои се и прочетеното досега: отвори витрината и виж какво вече е твое.",
        "Пет часа с книги за един ден носят медал. Броят се само страници, които се обръщат, и звук, който върви.",
        "Всяка година има свой печат: бронз, сребро или злато, според дните ти с книга.",
      ],
    },
  },
  {
    number: "0.7",
    day: "2026-12-25",
    news: {
      en: [
        "The heart beside your hedgehog is your reading of today. It is full with your goal: 30 minutes, or what you choose in Settings.",
        "You see on its face how it feels: beaming, wide awake, hungry for a story or asleep.",
      ],
      bg: [
        "Сърцето до таралежа е днешното ти четене. Пълни се до твоята цел: 30 минути или колкото избереш в Настройки.",
        "Как е таралежът, се вижда по лицето му: сияе, бодър е, гладен е за приказка или спи.",
      ],
    },
  },
  {
    number: "0.6",
    day: "2026-12-25",
    news: {
      en: [
        "The home screen carries your hedgehog's name. Tap it to go to its room.",
        "Beside its health you see how long you have read today.",
        "“Add book” has a cover of its own.",
        "The floor of the room reaches the edge of the screen, and small lights show what you can tap.",
      ],
      bg: [
        "Началният екран носи името на таралежа. Докосни го и влизаш в стаята му.",
        "До здравето му виждаш колко си чел днес.",
        "„Добави книга“ вече има своя корица.",
        "Подът на стаята стига до края на екрана, а малки светлинки показват какво можеш да докоснеш.",
      ],
    },
  },
  {
    number: "0.5",
    day: "2026-12-25",
    news: {
      en: [
        "Add a book with the empty one on the shelf, or from the menu.",
        "The menu is behind three dots at the top right.",
        "On an open Fold a page of text fills the whole screen. Two pages can be chosen under “Text”.",
        "A large screen shows the shelf whole, with your hedgehog beside its title.",
        "More text fits on every page.",
      ],
      bg: [
        "Добави книга от празната книга на рафта или от менюто.",
        "Менюто е зад трите точки горе вдясно.",
        "На разгънат Fold страницата заема целия екран. Две страници се избират от „Текст“.",
        "Големият екран показва целия рафт, а таралежът е до заглавието.",
        "На всяка страница се побира повече текст.",
      ],
    },
  },
  {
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
  },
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
