// What is new, version by version, in the words of a reader. This file is the place to write it: a new version is one
// entry at the top, with its day and a line for each thing that a reader notices, in every language. Its number stands in
// newest-version.ts, and the entry before it gets its own number as text.
import { NEWEST_VERSION } from "./newest-version.ts";
import { SETTLED_VERSIONS } from "./settled-versions.ts";
import type { Version } from "./version.ts";

/** The version that runs. */
const CURRENT: Version = {
  number: NEWEST_VERSION,
  day: "2026-12-31",
  news: {
    en: [
      "Full screen stays when you come back from a book. In a browser, the Back of the phone still ends it for a moment, and your next touch brings it back.",
      "On the shelf “Want to read” now stands at the very bottom.",
      "On the way into the ship no word stands above the picture any more.",
    ],
    bg: [
      "Целият екран си остава, когато се върнеш от книга. В браузъра „назад“ на телефона още го спира за миг, а следващото ти докосване го връща.",
      "На рафта „Искам да прочета“ вече е най-долу.",
      "При влизане в кораба отгоре вече не пише нищо.",
    ],
  },
};

/** Every version worth telling of, the newest first. */
export const VERSIONS: readonly [Version, ...Version[]] = [
  CURRENT,
  {
    number: "0.78",
    day: "2026-12-31",
    news: {
      en: [
        "Every cover on the shelf has one size. A long title gets smaller letters, and the book no longer grows.",
        "On Android: when the phone has no voice for the language of a book, a button takes you straight to its voices. Come back and the reading begins by itself.",
        "The app opens with less to load the first time.",
      ],
      bg: [
        "Всички корици на рафта са еднакво големи. Дългото заглавие се смалява, а книгата вече не расте.",
        "За Android: ако телефонът няма глас за езика на книгата, бутон те води направо при гласовете. Върни се и четенето тръгва само.",
        "При първото отваряне приложението зарежда по-малко.",
      ],
    },
  },
  {
    number: "0.77",
    day: "2026-12-30",
    news: {
      en: [
        "A new shelf with three planks: started, want to read, finished. Tap the ribbon on a cover and the book moves to your wishes; the rest happens by itself while you read.",
        "“What shall I read now?”: say how much time you have, and the hedgehog casts its line for you.",
        "When you finish a book, give it 1 to 5 paws and one sentence to remember it by.",
        "A goal for the year: how many books do you want to finish?",
        "Put your wishes in order, and write down books of paper too, by their title alone.",
      ],
      bg: [
        "Нов рафт с три дъски: започнати, искам да прочета, завършени. Докосни лентичката на корицата и книгата отива при желанията ти; другото става само, докато четеш.",
        "„Какво да чета сега?“: кажи колко време имаш и таралежът хвърля въдицата вместо теб.",
        "Щом завършиш книга, дай ѝ от 1 до 5 лапички и едно изречение за спомен.",
        "Цел за годината: колко книги искаш да прочетеш?",
        "Подреди желанията си и запиши и хартиени книги, само по заглавие.",
      ],
    },
  },
  {
    number: "0.76",
    day: "2026-12-30",
    news: {
      en: [
        "The whole screen is yours: the clock and the bars of the phone are gone while you are here. Swipe from the top edge to see them for a moment, or bring them back in Settings.",
        "In the browser too: an app on the home screen of Android opens on the whole screen, and in a tab you turn it on in Settings.",
        "On Android: the widget has all its words again after you have made it smaller and wide again.",
      ],
      bg: [
        "Целият екран е твой: часовникът и лентите на телефона ги няма, докато си тук. Плъзни пръст от горния край, за да ги видиш за малко, или си ги върни от „Настройки“.",
        "И в браузъра: приложението от началния екран на Android се отваря на цял екран, а в раздел на браузъра го включваш от „Настройки“.",
        "За Android: прозорчето с таралежа пак показва всичко, след като си го направил малко и после отново широко.",
      ],
    },
  },
  {
    number: "0.75",
    day: "2026-12-30",
    news: {
      en: [
        "On Android: your audiobooks are on the screen of a car with Android Auto. Open the app on the phone before you set off, then choose there or say what you want to hear.",
        "Free audiobooks come to the shelf in a browser too.",
      ],
      bg: [
        "За Android: аудиокнигите ти са на екрана на кола с Android Auto. Отвори приложението на телефона, преди да тръгнеш, после избирай от колата или кажи какво искаш да чуеш.",
        "Безплатните аудиокниги вече идват на рафта и в браузъра.",
      ],
    },
  },
  {
    number: "0.74",
    day: "2026-12-30",
    news: {
      en: [
        "My year: a picture to share, with your hours, your days and your books. It is on the page of the hedgehog and in the statistics, and it shows no title.",
      ],
      bg: [
        "Моята година: картинка за споделяне с твоите часове, дни и книги. Намираш я на страницата на таралежа и в статистиката, а заглавия на нея няма.",
      ],
    },
  },
  {
    number: "0.73",
    day: "2026-12-30",
    news: {
      en: [
        "Read on paper or somewhere else? Tap the plus in the cabin and add the time. Your hedgehog grows from it too.",
        "Free audiobooks have their proper title and author.",
      ],
      bg: [
        "Чете на хартия или другаде? Докосни плюса в каютата и добави времето. Таралежът расте и от него.",
        "Безплатните аудиокниги вече са с точното си заглавие и автор.",
      ],
    },
  },
  {
    number: "0.71",
    day: "2026-12-30",
    news: {
      en: [
        "A picture to share: your hedgehog in its boat before its ship, with its name and its level. It is on the page of the hedgehog, and it shows nothing of what you read.",
      ],
      bg: [
        "Картинка за споделяне: твоят таралеж в лодката пред кораба си, с името и нивото. Намираш я на страницата на таралежа, а на нея няма нищо от това, което четеш.",
      ],
    },
  },
  {
    number: "0.70",
    day: "2026-12-30",
    news: {
      en: [
        "Bookmarks in audiobooks: tap the ribbon in the player, and that second is kept. The list under “Bookmarks” leads back to it.",
        "A new button “Sound” in the player: long pauses between sentences can go by faster, and a quiet voice can be made louder, for each book on its own.",
      ],
      bg: [
        "Отметки в аудиокнигите: докосни лентичката в плейъра и секундата се запазва. Списъкът „Отметки“ те връща на нея.",
        "Нов бутон „Звук“ в плейъра: дългите паузи между изреченията може да минават по-бързо, а тихият глас да стане по-силен, за всяка книга поотделно.",
      ],
    },
  },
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
  ...SETTLED_VERSIONS,
];
