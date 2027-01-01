// The versions from 0.27 to 0.47, the newest first. Nobody changes them any more; when versions.ts grows too long, its last ones
// move to a file like this one.
import { OLDER_VERSIONS } from "./older-versions.ts";
import type { Version } from "./version.ts";

/** The versions before those of settled-versions.ts, down to the very first. */
export const EARLIER_VERSIONS: readonly Version[] = [
  {
    number: "0.47",
    day: "2026-12-27",
    news: {
      en: [
        "On Android a book that you add from the phone stays where it is: the app reads it there and makes no second copy. A book from a cloud is still fetched and kept inside the app.",
        "The X while a book is being added stops it at once.",
        "The menu has no row “Home” any more: its X, Back or a pull down lead there.",
      ],
      bg: [
        "На Android книга, която добавиш от телефона, остава там, където е: приложението я чете оттам и не прави второ копие. Книга от облак пак се сваля и се пази в приложението.",
        "Хиксът, докато се добавя книга, я спира веднага.",
        "В менюто вече няма ред „Начало“: дотам водят хиксът, „Назад“ или дръпване надолу.",
      ],
    },
  },
  {
    number: "0.46",
    day: "2026-12-27",
    news: {
      en: [
        "The first screen of the app lets you sign in with Google at once, or go on without a profile.",
      ],
      bg: ["Още на първия екран можеш да влезеш с Google или да продължиш без профил."],
    },
  },
  {
    number: "0.45",
    day: "2026-12-27",
    news: {
      en: [
        "Your books stay on the device where they are. The profile carries your hedgehog and your reading, and no longer a list of books that the other device could not open.",
      ],
      bg: [
        "Книгите ти остават на устройството, на което са. Профилът носи таралежа и четенето ти, а вече не и списък с книги, които другото устройство не може да отвори.",
      ],
    },
  },
  {
    number: "0.44",
    day: "2026-12-27",
    news: {
      en: [
        "On Android the buttons of a headset and of the lock screen stop a book that is read aloud, also when no recording was played before it.",
      ],
      bg: [
        "На Android бутоните на слушалките и на заключения екран спират четенето на глас, и когато преди това не е пускана аудиокнига.",
      ],
    },
  },
  {
    number: "0.43",
    day: "2026-12-27",
    news: {
      en: [
        "Your profile is better protected. “Sign out on all devices” helps when you have lost a phone, and for now a new profile needs an invitation.",
        "Files that somebody sends you can no longer fill the memory of your device: pictures in a PDF, comics and backups are looked at first.",
      ],
      bg: [
        "Профилът ти е по-добре защитен. „Излез от всички устройства“ помага, ако загубиш телефон, а нов профил засега се прави с покана.",
        "Файл, който някой ти изпрати, вече не може да запълни паметта на устройството ти: картинките в PDF, комиксите и резервните копия първо се проверяват.",
      ],
    },
  },
  {
    number: "0.42",
    day: "2026-12-27",
    news: {
      en: [
        "On a computer and on a tablet that lies the home screen is laid out anew: the hedgehog in the middle, below it the book that you are reading, large, and then your other books.",
      ],
      bg: [
        "На компютър и на легнал таблет началният екран е подреден наново: таралежът е в средата, под него е голяма книгата, която четеш, а после идват другите ти книги.",
      ],
    },
  },
  {
    number: "0.41",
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
  },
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
  ...OLDER_VERSIONS,
];
