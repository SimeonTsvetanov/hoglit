// What is new, version by version, in the words of a reader. This file is the place to write it: a new version is one
// entry at the top, with its day and a line for each thing that a reader notices, in every language. Its number stands in
// newest-version.ts, and the entry before it gets its own number as text.
import { NEWEST_VERSION } from "./newest-version.ts";
import { OLDER_VERSIONS } from "./older-versions.ts";
import type { Version } from "./version.ts";

/** The version that runs. */
const CURRENT: Version = {
  number: NEWEST_VERSION,
  day: "2026-12-27",
  news: {
    en: [
      "Signing in stands in the menu now: “Profile and sign-in”, just above Settings.",
      "It no longer asks for your year of birth, only whether you are 16.",
      "On a computer the first covers stand beside the book that you are reading, and the empty bar at the lower edge is gone.",
    ],
    bg: [
      "Входът вече е в менюто: „Профил и вход“, точно над „Настройки“.",
      "Вече не те питаме за годината на раждане, а само дали имаш 16.",
      "На компютър първите корици стоят до книгата, която четеш, а празната лента най-долу я няма.",
    ],
  },
};

/** Every version worth telling of, the newest first. */
export const VERSIONS: readonly [Version, ...Version[]] = [
  CURRENT,
  {
    number: "0.40",
    day: "2026-12-26",
    news: {
      en: [
        "Sign in with Google, if you like, and your hedgehog and your reading are on all your devices. The app works just as well without it.",
        "In your profile: “My data” as a file, a switch for the list of your books, and “Delete my profile”.",
      ],
      bg: [
        "Влез с Google, ако искаш, и таралежът и четенето ти са на всичките ти устройства. Приложението работи също толкова добре и без това.",
        "В профила: „Моите данни“ във файл, ключ за списъка с книгите ти и „Изтрий профила ми“.",
      ],
    },
  },
  {
    number: "0.39",
    day: "2026-12-26",
    news: {
      en: [
        "The app begins with your hedgehog: it lies there as a ball from the first moment on, unrolls to say hello, and bounces into its boat as the shelf appears.",
      ],
      bg: [
        "Приложението започва с таралежа ти: още от първия миг лежи на кълбо, разгъва се да те поздрави и скача в лодката си, докато се появява рафтът.",
      ],
    },
  },
  {
    number: "0.38",
    day: "2026-12-26",
    news: {
      en: [
        "Open the app, and your hedgehog comes to say hello, rolls into a ball and bounces back into its boat.",
        "The icon of the app is your hedgehog as a baby, with its book.",
      ],
      bg: [
        "Отвориш ли приложението, таралежът излиза да те поздрави, свива се на кълбо и скача обратно в лодката си.",
        "Иконата на приложението вече е бебето таралеж с книжката си.",
      ],
    },
  },
  {
    number: "0.37",
    day: "2026-12-26",
    news: {
      en: [
        "An audiobook that you open waits for you: it plays when you press Play. Leave the player, and it goes on or stays paused, as you left it.",
        "Your hedgehog sets off only when all of it is drawn: no more empty sleeves in the air on the way to its room.",
      ],
      bg: [
        "Отворената аудиокнига те чака: тръгва, когато натиснеш „Пусни“. Излезеш ли от плейъра, тя продължава или стои на пауза, както си я оставил.",
        "Таралежът тръгва чак когато е нарисуван целият: край на празните ръкави във въздуха по пътя към стаята.",
      ],
    },
  },
  {
    number: "0.36",
    day: "2026-12-26",
    news: {
      en: [
        "Search in a book or in the dictionary, and your hedgehog looks with its magnifying glass.",
        "In “Your reading” the numbers count up, and the days, the months and the books on the shelf grow into place.",
      ],
      bg: [
        "Потърсиш ли нещо в книга или в речника, таралежът гледа с лупата си.",
        "В „Твоето четене“ числата се броят нагоре, а дните, месеците и книгите на рафта порастват.",
      ],
    },
  },
  {
    number: "0.35",
    day: "2026-12-26",
    news: {
      en: [
        "Take a book off the shelf, and your hedgehog carries it away. With Undo it brings the book back.",
        "Give a gift or a reward a place in the room: your hedgehog climbs its ladder and hangs it up with a hammer.",
      ],
      bg: [
        "Махнеш ли книга от рафта, таралежът я отнася. С „Върни“ я донася обратно.",
        "Избереш ли място за подарък или награда в стаята, таралежът се качва по стълбата и ги закача с чукче.",
      ],
    },
  },
  {
    number: "0.34",
    day: "2026-12-26",
    news: {
      en: [
        "Reach the goal of the day, and your hedgehog hops for joy, with hearts and stars around it.",
        "For a new level a gift comes down on a parachute, and your hedgehog catches it.",
        "Close a book that you have read or heard to its end, and your hedgehog holds it up like a cup.",
        "A book of one page counts as read too, once it was open long enough.",
      ],
      bg: [
        "Стигнеш ли дневната цел, таралежът подскача от радост сред сърца и звезди.",
        "За ново ниво пада подарък с парашут и таралежът го хваща.",
        "Затвориш ли книга, която си прочел или изслушал докрай, той я вдига като купа.",
        "И книга от една страница вече се брои за прочетена, щом е била отворена достатъчно дълго.",
      ],
    },
  },
  {
    number: "0.33",
    day: "2026-12-26",
    news: {
      en: [
        "Tap your hedgehog, and it leaps to the round door of its burrow, goes in, and sits down on its rug.",
        "When you leave the room, it leaps back into its boat.",
      ],
      bg: [
        "Докоснеш ли таралежа, той скача до кръглата врата на къщичката си, влиза и сяда на килимчето.",
        "Излезеш ли от стаята, той скача обратно в лодката.",
      ],
    },
  },
  {
    number: "0.32",
    day: "2026-12-26",
    news: {
      en: [
        "Open an audiobook, and your hedgehog puts its headphones on, presses the button, and the sound begins.",
        "Close it, and the headphones come off. While the sound goes on, your hedgehog keeps them on in its boat.",
        "An audiobook that still plays can be removed from the shelf. The app said that it was open elsewhere.",
      ],
      bg: [
        "Отвориш ли аудиокнига, таралежът ти слага слушалките, натиска копчето и звукът тръгва.",
        "Затвориш ли я, той ги сваля. Докато звукът продължава, си слуша с тях в лодката.",
        "Аудиокнига, която още звучи, вече може да се махне от рафта. Досега излизаше, че е отворена другаде.",
      ],
    },
  },
  {
    number: "0.31",
    day: "2026-12-26",
    news: {
      en: ["In the Android app the file window offers audiobooks again. They were grey there."],
      bg: [
        "В приложението за Android прозорецът за файлове отново дава и аудиокнигите. Досега там бяха сиви.",
      ],
    },
  },
  {
    number: "0.30",
    day: "2026-12-26",
    news: {
      en: [
        "Close a book, and your hedgehog shuts it, rolls itself into a ball and bounces back into its boat.",
        "Whoever has not read for a week finds it rolled up. It is never ill: read a page or two, and it unrolls.",
      ],
      bg: [
        "Затвориш ли книга, таралежът ти я захлопва, свива се на кълбо и подскача обратно в лодката си.",
        "Ако не си чел седмица, ще го намериш свит на кълбо. Нищо му няма: прочети страничка и ще се разгъне.",
      ],
    },
  },
  {
    number: "0.29",
    day: "2026-12-26",
    news: {
      en: [
        "Your hedgehog opens the book: it leaps to it in the clothes you chose, takes the cover by its edge, and you are on the page.",
        "In a hurry? A tap anywhere, and the page is there at once.",
      ],
      bg: [
        "Таралежът ти отваря книгата: доскача с дрехите, които си му избрал, хваща корицата за ръба и вече си на страницата.",
        "Ако бързаш, докосни където и да е и страницата е там веднага.",
      ],
    },
  },
  {
    number: "0.28",
    day: "2026-12-26",
    news: {
      en: [
        "Your hedgehog brings the new book now: it pulls it in on a rope, step by step with the file, or catches it with a rod.",
        "Go on reading meanwhile: a tap beside the picture makes it a small line, and the hedgehog on it brings the picture back.",
        "An audiobook that is being added says how much of it is there.",
      ],
      bg: [
        "Таралежът вече сам носи новата книга: дърпа я с въже, стъпка по стъпка според файла, или я лови с въдица.",
        "През това време можеш да четеш: докосни встрани от картинката и тя става малка лента, а таралежът на нея я връща.",
        "Докато се добавя аудиокнига, се вижда колко процента от нея са готови.",
      ],
    },
  },
  {
    number: "0.27",
    day: "2026-12-26",
    news: {
      en: [
        "Documents open: DOCX, ODT and RTF, with their headings, notes, lists, tables and pictures.",
        "Letters and colours are yours and not those of the document, and one without headings gets its chapters by their titles.",
      ],
      bg: [
        "Отварят се и документи: DOCX, ODT и RTF, със заглавията, бележките, списъците, таблиците и картинките им.",
        "Шрифтът и цветовете са твоите, а не на документа. Ако в него няма заглавия, приложението намира главите по името им.",
      ],
    },
  },
  {
    number: "0.26",
    day: "2026-12-26",
    news: {
      en: ["Comics in CBR and CB7 open too, so nearly every comic does now."],
      bg: ["Отварят се и комикси във формат CBR и CB7, а с тях и почти всички комикси."],
    },
  },
  {
    number: "0.25",
    day: "2026-12-26",
    news: {
      en: [
        "PDF files open, page by page as they were printed, with their contents. Also old scanned books.",
        "Two fingers or two taps make a page larger, and it becomes sharp again. “Pages” shows it as wide as the window.",
        "Where a PDF holds letters and not only pictures of them, you can search in it and have it read aloud.",
      ],
      bg: [
        "Отварят се PDF файлове, страница по страница, както са отпечатани, със съдържанието им. Също и стари сканирани книги.",
        "Два пръста или две докосвания уголемяват страницата и тя отново става ясна. „Страници“ я показва широка колкото екрана.",
        "Когато в един PDF има букви, а не само техни снимки, можеш да търсиш в него и да го слушаш на глас.",
      ],
    },
  },
  {
    number: "0.24",
    day: "2026-12-26",
    news: {
      en: [
        "Comics open: CBZ and CBT. A page stands whole in the window, and grows under two fingers or two taps.",
        "In a wide window two pages lie side by side, and a manga goes from right to left when its file says so.",
        "The line under a comic says which page you are on, and a bookmark remembers the page.",
      ],
      bg: [
        "Отварят се комикси: CBZ и CBT. Страницата се вижда цяла и се уголемява с два пръста или с две докосвания.",
        "На широк екран две страници стоят една до друга, а мангата върви отдясно наляво, когато файлът ѝ го казва.",
        "Редът под комикса казва на коя страница си, а отметката помни страницата.",
      ],
    },
  },
  {
    number: "0.23",
    day: "2026-12-26",
    news: {
      en: [
        "Kindle books open: MOBI and AZW3, with their cover, their contents, their links and their pictures.",
        "A book from the Amazon store has a lock that only their own apps can open. The app says so when you add one.",
      ],
      bg: [
        "Отварят се и книги за Kindle: MOBI и AZW3, с корицата, съдържанието, връзките и картинките им.",
        "Книга от магазина на Amazon има заключване, което отварят само техните приложения. Приложението ти го казва, когато добавиш такава.",
      ],
    },
  },
  {
    number: "0.22",
    day: "2026-12-26",
    news: {
      en: [
        "Five more kinds of books open: FB2, SFB, plain text, Markdown and web pages, each also in a ZIP.",
        "The chapters are found by their titles, so the contents, the search and the statistics work as in any book.",
        "Old Bulgarian texts open with the right letters, whatever program wrote them.",
      ],
      bg: [
        "Отварят се още пет вида книги: FB2, SFB, обикновен текст, Markdown и уеб страници, всеки и в ZIP.",
        "Главите се намират по заглавията им, така че съдържанието, търсенето и статистиката работят като във всяка книга.",
        "Старите български текстове се отварят с правилните букви, независимо с каква програма са писани.",
      ],
    },
  },
  ...OLDER_VERSIONS,
];
