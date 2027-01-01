// What is new, version by version, in the words of a reader. This file is the place to write it: a new version is one
// entry at the top, with its day and a line for each thing that a reader notices, in every language. Its number stands in
// newest-version.ts, and the entry before it gets its own number as text.
import { NEWEST_VERSION } from "./newest-version.ts";
import { SETTLED_VERSIONS } from "./settled-versions.ts";
import type { Version } from "./version.ts";

/** The version that runs. */
const CURRENT: Version = {
  number: NEWEST_VERSION,
  day: "2027-01-02",
  news: {
    en: [
      "On an Android phone your hedgehog reminds you to read: once a day at eight in the evening, and only if the goal of the day is not reached yet. The phone asks you first.",
      "You move the hour or turn the reminder off in Settings, under “Reading reminder”.",
    ],
    bg: [
      "На телефон с Android таралежът ти напомня да четеш: веднъж на ден в 20:00 и само ако целта за деня още не е стигната. Телефонът първо те пита.",
      "Сменяш часа или го изключваш от Настройки, в „Напомняне за четене“.",
    ],
  },
};

/** Every version worth telling of, the newest first. */
export const VERSIONS: readonly [Version, ...Version[]] = [
  CURRENT,
  {
    number: "0.88",
    day: "2027-01-01",
    news: {
      en: [
        "On Android the volume buttons turn pages only in a text that you read yourself. While a book is read aloud, also during a pause, they change the volume.",
        "And if you never want to turn pages with them, switch that off in Settings, under “Reading”.",
      ],
      bg: [
        "На Android бутоните за звука прелистват само текст, който четеш с очи. Докато книгата се чете на глас, дори на пауза, те сменят силата на звука.",
        "А ако изобщо не искаш да прелистваш с тях, изключи го от Настройки, в „Четене“.",
      ],
    },
  },
  {
    number: "0.87",
    day: "2027-01-01",
    news: {
      en: [
        "The older documents of Word open too: DOC files from 1997 to 2007, with their headings, lists, tables, notes and pictures.",
        "CHM opens as well, the help files of Windows in which many books were given on, with their contents and links.",
        "Scanned books in DJVU open too: each page as it was printed, and you can search in it and listen to it when there is text behind the page.",
        "A web page that your browser saved in one file (MHTML) opens with its pictures.",
      ],
      bg: [
        "Отварят се и по-старите документи на Word: DOC файловете от 1997 до 2007 г., със заглавията, списъците, таблиците, бележките и картинките им.",
        "Отваря се и CHM, помощните файлове на Windows, в които се разпространяваха много книги, със съдържанието и връзките им.",
        "Отварят се и сканираните книги в DJVU: всяка страница е както е отпечатана, а когато зад нея има текст, можеш да търсиш в нея и да я слушаш.",
        "Отваря се и уеб страница, която браузърът ти е запазил в един файл (MHTML), с картинките ѝ.",
      ],
    },
  },
  {
    number: "0.86",
    day: "2026-12-31",
    news: {
      en: [
        "Bulgarian books are read aloud by “Woman 1”, the first of our own voices, unless you have chosen another one. In a browser you download the voices once.",
        "When you scroll and listen, the text always goes along with the voice, and the voice begins with a sentence that begins on your screen.",
      ],
      bg: [
        "Българските книги вече ги чете „Женски глас 1“, първият от нашите гласове, освен ако не си избереш друг. В браузър гласовете се свалят веднъж.",
        "Когато четеш със скролване и слушаш, текстът винаги върви заедно с гласа, а гласът започва от изречение, чието начало е на екрана ти.",
      ],
    },
  },
  {
    number: "0.85",
    day: "2026-12-31",
    news: {
      en: [
        "Six Bulgarian voices for reading aloud, beside those of your phone. In a Bulgarian book press “Read aloud” and then the button for the voice: listen to each of them and choose. They read without a connection, and you change them whenever you want. The Android app brings them; in a browser you download them once (43.1 MB).",
      ],
      bg: [
        "Шест български гласа за четене на глас, освен тези на телефона. В българска книга натисни „Прочети на глас“ и после бутона за гласа: чуй всеки от тях и си избери. Четат и без интернет и ги сменяш, когато поискаш. В приложението за Android са вътре, а в браузър се свалят веднъж (43,1 MB).",
      ],
    },
  },
  {
    number: "0.84",
    day: "2026-12-31",
    news: {
      en: [
        "Make shelves of your own: press the three dots of a book, then “My shelves”. A shelf has the name you give it, and one book can stand on several.",
        "“Remove from the shelf” is now called “Remove from the library”, because that is what it does: the whole book goes. From a shelf of yours you take a book with the X beside it, and the book stays.",
      ],
      bg: [
        "Направи си свои рафтове: натисни трите точки на книгата и после „Мои рафтове“. Рафтът носи името, което му дадеш, а една книга може да е на няколко.",
        "„Махни от рафта“ вече се казва „Махни от библиотеката“, защото точно това прави: маха цялата книга. От твой рафт вадиш книга с хиксчето до нея и тя си остава при теб.",
      ],
    },
  },
  {
    number: "0.83",
    day: "2026-12-31",
    news: {
      en: [
        "The app is always on the whole screen, and there is nothing to set for it any more. In the browser of a phone it begins with your first tap.",
      ],
      bg: [
        "Приложението е винаги на цял екран и вече няма какво да настройваш за това. В браузъра на телефона започва с първото ти докосване.",
      ],
    },
  },
  {
    number: "0.82",
    day: "2026-12-31",
    news: {
      en: [
        "On Android a book that you have just added opens again, also when you close the app right after adding it. Before, the app could forget where its file lies.",
      ],
      bg: [
        "На Android току-що добавената книга се отваря и ако затвориш приложението веднага след това. Преди то можеше да забрави къде е файлът ѝ.",
      ],
    },
  },
  {
    number: "0.81",
    day: "2026-12-31",
    news: {
      en: [
        "In a browser on a phone the full screen comes back with your very first tap after Back. Before, it stayed away while you tapped quickly.",
        "The first start without a connection no longer looks for Google when nobody signs in.",
      ],
      bg: [
        "В браузъра на телефона целият екран се връща още с първото ти докосване след „назад“. Преди не се връщаше, ако докосваш бързо.",
        "Първото пускане без интернет вече не търси Google, когато никой не се вписва.",
      ],
    },
  },
  {
    number: "0.80",
    day: "2026-12-31",
    news: {
      en: [
        "Time with a book of paper, or in another app: choose any day from a calendar and pull the sun over the sky to the hour when you began.",
      ],
      bg: [
        "Време с хартиена книга или в друго приложение: избираш който и да е ден от календар и теглиш слънцето по небето до часа, в който започна.",
      ],
    },
  },
  {
    number: "0.79",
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
  },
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
  ...SETTLED_VERSIONS,
];
