// The versions from 0.49 to 0.69, the newest first. Nobody changes them any more; when versions.ts grows too long, its last ones
// move to a file like this one.
import { EARLIER_VERSIONS } from "./earlier-versions.ts";
import type { Version } from "./version.ts";

/** The versions before those of versions.ts, down to the very first. */
export const SETTLED_VERSIONS: readonly Version[] = [
  {
    number: "0.69",
    day: "2026-12-30",
    news: {
      en: [
        "Free books inside the app: about 3,000 to read and 2,000 to listen to, in English and a few in Bulgarian. Open the menu, touch “Free books”, and your hedgehog brings the one you choose to your shelf.",
        "In a browser the free books to read open at Project Gutenberg, and you add the file yourself. On Android one touch is enough.",
      ],
      bg: [
        "Безплатни книги вътре в приложението: около 3000 за четене и 2000 за слушане, на английски и няколко на български. Отвори менюто, докосни „Безплатни книги“ и таралежчето ти носи избраната на рафта.",
        "В браузър безплатните книги за четене се отварят в Project Gutenberg и сам добавяш файла. На Android стига едно докосване.",
      ],
    },
  },
  {
    number: "0.68",
    day: "2026-12-30",
    news: {
      en: [
        "Your hedgehog on the home screen of your Android phone: a widget shows how it is and what you have read today, and its button goes on with your book.",
      ],
      bg: [
        "Таралежчето ти на началния екран на Android телефона: прозорче показва как е и колко си чел днес, а бутонът продължава книгата ти.",
      ],
    },
  },
  {
    number: "0.67",
    day: "2026-12-30",
    news: {
      en: [
        "On Android your hedgehog and your places in the books are safe: when the phone runs out of space and empties the app, they come back by themselves.",
        "On Android the app no longer closes when the page of a book stops: it comes back to the same page.",
      ],
      bg: [
        "На Android таралежчето ти и местата в книгите са на сигурно: ако телефонът остане без място и изпразни приложението, те се връщат сами.",
        "На Android приложението вече не се затваря, ако екранът с книгата спре: връща те на същата страница.",
      ],
    },
  },
  {
    number: "0.66",
    day: "2026-12-30",
    news: {
      en: [
        "A tap anywhere on a picture of a book opens it, not only one on the small glass.",
        "A picture that you have made larger no longer flickers while you move it.",
      ],
      bg: [
        "Картинката в книгата се отваря с докосване където и да е по нея, а не само по лупичката.",
        "Увеличената картинка вече не премигва, докато я местиш.",
      ],
    },
  },
  {
    number: "0.65",
    day: "2026-12-30",
    news: {
      en: [
        "Look closer at the pictures of a book: tap the small glass in the corner of a picture. Your hedgehog puts on its monocle and leads you through it, and two fingers or a double tap make the picture larger.",
      ],
      bg: [
        "Разгледай картинките в книгата отблизо: докосни лупичката в ъгъла на картинката. Таралежчето си слага монокъла и те води през него, а с два пръста или с двойно докосване картинката става по-голяма.",
      ],
    },
  },
  {
    number: "0.64",
    day: "2026-12-30",
    news: {
      en: [
        "The converter takes audiobooks too: many MP3 files become one with chapters, or one becomes a file for each chapter. M4B and M4A as well, and the sound stays exactly the same.",
      ],
      bg: [
        "Конверторът приема и аудиокниги: много MP3 файлове стават един с глави, или един става файл за всяка глава. Също и M4B и M4A, а звукът остава съвсем същият.",
      ],
    },
  },
  {
    number: "0.63",
    day: "2026-12-30",
    news: {
      en: [
        "Convert a book into another format: EPUB, KEPUB for Kobo, FB2, Word, a web page or text. In the menu, or in the sheet of a book on the shelf.",
        "The converter also repairs pictures and covers that e-ink readers do not show, for a small, a medium or a large screen.",
      ],
      bg: [
        "Конвертирай книга в друг формат: EPUB, KEPUB за Kobo, FB2, Word, уеб страница или текст. От менюто или от прозореца на книга от рафта.",
        "Конверторът оправя и картинките и кориците, които електронните четци не показват – за малък, среден или голям екран.",
      ],
    },
  },
  {
    number: "0.62",
    day: "2026-12-29",
    news: {
      en: [
        "Scroll down through the whole book instead of turning pages: in “Text”, “Scroll down”. For PDF and comics too. Until you choose it, everything stays page by page.",
      ],
      bg: [
        "Чети със скролване надолу през цялата книга, вместо да прелистваш: в „Текст“ избери „Скролване надолу“. Важи и за PDF и комикси. Докато не го избереш, всичко си остава по страници.",
      ],
    },
  },
  {
    number: "0.61",
    day: "2026-12-28",
    news: {
      en: [
        "Warm light for the pages of a book: in “Text”, from 0 to 100 %, with the marks weak, medium and strong. It covers pictures, comics and PDF too.",
      ],
      bg: [
        "Топла светлина за страниците на книгата: в „Текст“, от 0 до 100 %, с отметки слабо, средно и силно. Важи и за картинките, комиксите и PDF.",
      ],
    },
  },
  {
    number: "0.60",
    day: "2026-12-28",
    news: {
      en: [
        "The Android app asks the phone for the full speed of its screen, and again each time you come back to it, so that everything moves as smoothly as on the web.",
        "The door of the cabin opens more slowly, and there is time to look in before you go through it.",
      ],
      bg: [
        "Приложението за Android иска от телефона пълната скорост на екрана, и то всеки път, когато се върнеш в него, за да е всичко толкова плавно, колкото и в уеб.",
        "Вратата на каютата се отваря по-бавно и има време да надникнеш, преди да влезеш.",
      ],
    },
  },
  {
    number: "0.59",
    day: "2026-12-28",
    news: {
      en: [
        "What moves is smoother on phones: the way into the ship and out of it, opening and closing a book, the start of the app.",
        "Small notes such as “off the shelf” with “Undo” go by themselves after a few seconds, or at once when you touch anything else.",
        "When you close a book, the shelf glides back to its top.",
      ],
      bg: [
        "Движенията са по-плавни на телефон: влизането в кораба и излизането от него, отварянето и затварянето на книга, началото на приложението.",
        "Малките съобщения като „вече не е на рафта“ с „Върни“ изчезват сами след няколко секунди или веднага щом докоснеш нещо друго.",
        "Когато затвориш книга, рафтът плавно се връща най-горе.",
      ],
    },
  },
  {
    number: "0.58",
    day: "2026-12-28",
    news: {
      en: [
        "Going into the ship and coming out of it is smooth again, on phones too.",
        "While you are in a cabin, the app draws far less, and that spares your battery.",
      ],
      bg: [
        "Влизането в кораба и излизането от него пак са плавни, и на телефон.",
        "Докато си в каюта, приложението рисува много по-малко и така пази батерията.",
      ],
    },
  },
  {
    number: "0.57",
    day: "2026-12-28",
    news: {
      en: [
        "On the shelf the book you are reading comes first, and the field to find a book now stands below it.",
        "While your hedgehog brings a book, a small line at the top asks you to wait.",
        "When it fishes for the book, you now see the per cent too.",
      ],
      bg: [
        "На рафта първа е книгата, която четеш, а полето за търсене вече стои под нея.",
        "Докато таралежът носи книга, малък ред най-горе те моли да изчакаш.",
        "И при риболова вече се виждат процентите.",
      ],
    },
  },
  {
    number: "0.56",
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
  },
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
  ...EARLIER_VERSIONS,
];
