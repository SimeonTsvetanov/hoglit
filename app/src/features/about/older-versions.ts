// The versions from 0.10 to 0.25, the newest first. Nobody changes them any more.
import { FIRST_VERSIONS } from "./first-versions.ts";
import type { Version } from "./version.ts";

/** The older versions that readers got, down to the very first. */
export const OLDER_VERSIONS: readonly Version[] = [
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
  {
    number: "0.21",
    day: "2026-12-26",
    news: {
      en: [
        "“Save a backup” in Settings puts everything into one file: your hedgehog, reading time, places, notes, words and, if you want them, the books.",
        "The file goes only where you put it. With it you move to another phone, or from the browser into the Android app.",
        "A new device asks at the start whether you already have a hedgehog, and takes the file at once.",
        "Restoring joins the two: nothing that is on the device already is lost, and no hour counts twice.",
      ],
      bg: [
        "„Запази копие“ в Настройки събира всичко в един файл: таралежа, времето за четене, местата, бележките, думите и, ако искаш, книгите.",
        "Файлът отива само там, където го сложиш. С него се местиш на друг телефон или от браузъра в приложението за Android.",
        "Новото устройство още в началото пита дали вече имаш таралеж и взема файла веднага.",
        "При връщането двете се събират: нищо от устройството не се губи и никой час не се брои два пъти.",
      ],
    },
  },
  {
    number: "0.20",
    day: "2026-12-26",
    news: {
      en: [
        "Hold a word in a book and press “Dictionary”: its meaning is there, also without a connection.",
        "The English dictionary, with 147,000 words, is fetched once. For any other language add one of your own as a file.",
        "Every word that is found is kept with its sentence in “My words”, beside your notes. A press leads back to its page.",
        "The list can be saved as a table, for a program that helps you to learn words.",
      ],
      bg: [
        "Задръж дума в книга и натисни „Речник“: значението ѝ е там, и без интернет.",
        "Английският речник със 147 000 думи се взема веднъж. За всеки друг език добави свой речник като файл.",
        "Всяка намерена дума се пази с изречението си в „Моите думи“, до бележките. С едно натискане се връщаш на страницата ѝ.",
        "Списъкът може да се запази като таблица за програма, с която се учат думи.",
      ],
    },
  },
  {
    number: "0.19",
    day: "2026-12-25",
    news: {
      en: [
        "The app reads your books aloud, with a voice of your device: “Read aloud”, behind the three dots of an open book.",
        "The sentence that is read is marked, and the pages turn by themselves. Turn to another page, and the voice goes on there.",
        "It has its own speed, voice and sleep timer, and the buttons of the lock screen work.",
        "The hedgehog counts these minutes as listening.",
      ],
      bg: [
        "Приложението чете книгите ти на глас, с глас от устройството: „Прочети на глас“ зад трите точки в отворена книга.",
        "Изречението, което се чете, е отбелязано, а страниците се обръщат сами. Обърни на друга страница и гласът продължава оттам.",
        "Има своя скорост, глас и таймер за сън, а бутоните на заключения екран работят.",
        "Таралежът брои тези минути като слушане.",
      ],
    },
  },
  {
    number: "0.18",
    day: "2026-12-25",
    news: {
      en: [
        "Hold your finger on a word in a book, and it has a handle at each side at once. Drag one to take more words or fewer.",
        "Or hold, and go on over the text without letting go: whole words join.",
        "While you drag, the colours step aside. They come back when you let go.",
      ],
      bg: [
        "Задръж пръст върху дума в книгата и от двете ѝ страни веднага излизат дръжки. Дръпни някоя, за да хванеш повече или по-малко думи.",
        "Или задръж и продължи по текста, без да пускаш: добавят се цели думи.",
        "Докато дърпаш, цветовете се скриват. Връщат се, щом пуснеш.",
      ],
    },
  },
  {
    number: "0.17",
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
  },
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
  ...FIRST_VERSIONS,
];
