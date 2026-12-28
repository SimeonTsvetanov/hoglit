// What is new, version by version, in the words of a reader. This file is the place to write it: a new version is one
// entry at the top, with its day and a line for each thing that a reader notices, in every language. Its number stands in
// newest-version.ts, and the entry before it gets its own number as text.
import { NEWEST_VERSION } from "./newest-version.ts";
import { EARLIER_VERSIONS } from "./earlier-versions.ts";
import type { Version } from "./version.ts";

/** The version that runs. */
const CURRENT: Version = {
  number: NEWEST_VERSION,
  day: "2026-12-28",
  news: {
    en: [
      "Behind the opening door you now see the cabin itself, with its lamp, books and porthole.",
      "Your hedgehog has found its tongue: presents, finds, guests and the things in the cabin have new, more playful words.",
      "The whole ship and the chest are now two small buttons at the top right, and the floor of the cabin is free.",
    ],
    bg: [
      "Зад отварящата се врата вече се вижда самата каюта: с лампата, книгите и кръглия прозорец.",
      "Таралежът се разприказва: подаръците, находките, гостите и нещата в каютата имат нови, по-закачливи думи.",
      "Целият кораб и сандъкът вече са две малки копчета горе вдясно, а подът на каютата е свободен.",
    ],
  },
};

/** Every version worth telling of, the newest first. */
export const VERSIONS: readonly [Version, ...Version[]] = [
  CURRENT,
  {
    number: "0.55",
    day: "2026-12-28",
    news: {
      en: [
        "The hedgehog now goes into its cabin from the deck of its ship, through a round door that opens for it.",
        "Every cabin has a round porthole, and walls up to the ceiling. Above the ship waves a large flag with a hedgehog on it.",
      ],
      bg: [
        "Таралежът вече влиза в каютата си от палубата на кораба, през кръгла врата, която се отваря пред него.",
        "Всяка каюта има кръгъл прозорец и стени чак до тавана. Над кораба се вее голямо знаме с таралеж.",
      ],
    },
  },
  {
    number: "0.54",
    day: "2026-12-28",
    news: {
      en: [
        "The room of the hedgehog is now the first cabin of a boat, and the boat grows with your reading: eight cabins and a lookout among the stars, one after the other.",
        "Every sixth day with a book, a piece of furniture bites. Pull it out of the sea and put it into the cabin you like: 84 pieces in 14 sets.",
        "The new levels bring 49 more gifts, and the rewards for hours bring paints for the furniture. A level that you have reached is never lost.",
      ],
      bg: [
        "Стаята на таралежа вече е първата каюта на лодка, а лодката расте с четенето ти: осем каюти и наблюдателница сред звездите, една след друга.",
        "На всеки шести ден с книга кълве по една мебел. Издърпай я от морето и я сложи в каютата, която харесваш: 84 неща в 14 комплекта.",
        "Новите нива носят още 49 подаръка, а наградите за часове: бои за мебелите. Стигнато ниво вече никога не се губи.",
      ],
    },
  },
  {
    number: "0.53",
    day: "2026-12-28",
    news: {
      en: [
        "The Android app asks the phone for its smoothest screen, 120 pictures a second where it has them, as the browser gets.",
      ],
      bg: [
        "Android приложението иска от телефона най-плавния му екран, 120 кадъра в секунда, където го има, както го получава браузърът.",
      ],
    },
  },
  {
    number: "0.52",
    day: "2026-12-28",
    news: {
      en: [
        "“Removed” no longer stays over your page: it leaves after six seconds, or at once when you tap the page.",
      ],
      bg: [
        "„Махнато“ вече не стои над страницата: изчезва след шест секунди или веднага щом докоснеш страницата.",
      ],
    },
  },
  {
    number: "0.51",
    day: "2026-12-28",
    news: {
      en: [
        "Tap the small number of a note, such as [1], and the note opens over the page. “Go to the note” leads to where it stands.",
        "A link inside a book leads to its place, and Back returns to your page.",
      ],
      bg: [
        "Докосни малкото число на бележка, например [1], и бележката се отваря над страницата. „Към бележката“ води до мястото ѝ.",
        "Връзка вътре в книгата води до мястото си, а „Назад“ те връща на твоята страница.",
      ],
    },
  },
  {
    number: "0.50",
    day: "2026-12-28",
    news: {
      en: [
        "“Translate” is new beside “Copy”: the words you select, or a highlight, open in Google Translate.",
        "Words stay whole at the end of a line. Who wants them split switches it on in “Text”.",
      ],
      bg: [
        "„Преведи“ е нов бутон до „Копирай“: избраните думи или подчертаното се отварят в Google Преводач.",
        "Думите вече не се пренасят в края на реда. Който го иска, го включва от „Текст“.",
      ],
    },
  },
  {
    number: "0.49",
    day: "2026-12-28",
    news: {
      en: [
        "The first screens are new: everything is on one page, on a small phone as on a tablet, standing or lying.",
        "“Sign in with Google” is the button that you know from other apps, and the language is a small switch in the corner.",
        "A backup is restored in Settings. The first screen no longer asks for it.",
      ],
      bg: [
        "Първите екрани са нови: всичко е на една страница, на малък телефон и на таблет, изправен или легнал.",
        "„Вход с Google“ е бутонът, който познаваш от другите приложения, а езикът е малък превключвател в ъгъла.",
        "Резервно копие се връща от Настройки. Първият екран вече не пита за него.",
      ],
    },
  },
  {
    number: "0.48",
    day: "2026-12-27",
    news: {
      en: [
        "Words that are highlighted already take the new colour in place of the old one, and no second colour lies on top.",
        "Select highlighted words again, and “Remove” takes the highlight away.",
      ],
      bg: [
        "Вече маркирани думи приемат новия цвят на мястото на стария и върху тях не ляга втори цвят.",
        "Избери маркирани думи пак и „Махни“ маха маркирането.",
      ],
    },
  },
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
  ...EARLIER_VERSIONS,
];
