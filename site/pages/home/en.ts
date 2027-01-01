// The home page in English.
import type { HomeTexts } from "./texts.ts";

/** The texts of the home page in English. */
export const HOME_EN: HomeTexts = {
  title: "{name}: ebook and audiobook reader with a pet",
  description:
    "Open your own ebooks and audiobooks in one place, on phone, tablet and computer, and watch a hedgehog grow as you read. No ads, no account needed.",
  opening: {
    lines: ["Read.", "Your hedgehog grows."],
    lead: "{name} is a free ebook and audiobook app for phone, tablet and computer, with a hedgehog that grows as you read.",
    button: "Open {name}",
    enter: "Step inside",
    note: "Free · no ads · no sign-up",
    hint: "Scroll and set sail",
    picture: "A small hedgehog reads a book in a boat on the open sea.",
  },
  steps: [
    { big: "{stepMinutes} minutes", text: "with a book today, and Quill grows by one step." },
    { big: "{levels} levels", text: "and a small boat becomes a great ship." },
    { big: "{cabins} cabins", text: "are waiting inside. Come aboard!" },
  ],
  cabinsHeading: "What is on board",
  cabins: {
    home: {
      room: "The cabin",
      heading: "Read the way you like",
      text: "Turn pages or scroll down. Choose the letters, the colour of the page and a warm light for the evening.",
      points: [
        "Notes and highlights in 4 colours",
        "A dictionary that works offline",
        "Translation of the words you choose",
      ],
      screen: "A page of a book with a panel for page colour, warm light and letters.",
    },
    library: {
      room: "The library",
      heading: "All your books on one shelf",
      text: "Started, new, finished, and the ones you want to read. You can make shelves of your own too.",
      points: [
        "Books, comics, documents and audio together",
        "“What shall I read now?” chooses for you",
        "Paper books can be listed too",
      ],
      screen: "The start screen: the hedgehog, the book you are reading and a shelf of covers.",
    },
    music: {
      room: "The music cabin",
      heading: "Listen to your audiobooks",
      text: "Play your own MP3 and M4B files with chapters, bookmarks and the speed you like, also with the screen off.",
      points: [
        "Sleep timer",
        "A louder voice and shorter pauses",
        "Remembers your place in every book",
      ],
      screen: "The audiobook player with a cover, the chapter and buttons for speed and timer.",
    },
    galley: {
      room: "The galley",
      heading: "Cook a book for another reader",
      text: "The converter turns a book into EPUB, KEPUB for Kobo, FB2, Word, a web page or plain text.",
      points: [
        "Fits the pictures to the screen of your e-reader",
        "Many MP3 files become one audiobook",
        "All of it happens on your device",
      ],
      screen: "The converter: a choice of EPUB, KEPUB and FB2, and the size of the screen.",
    },
    guest: {
      room: "The guest cabin",
      heading: "Let the book read itself aloud",
      text: "The voice of your device reads, the sentence lights up, and the pages turn by themselves. Bulgarian books have {voices} voices of our own.",
      points: [
        "Starts from the sentence you see",
        "Speed from 0.75× to 2×",
        "Sleep timer for the evening",
      ],
      screen: "The panel for reading aloud with a choice of speed.",
    },
    chart: {
      room: "The chart room",
      heading: "See how much you read",
      text: "A calendar of the days with a book, and the hours of the month, the year and in total.",
      points: [
        "A goal for the day and for the year",
        "Time with a paper book counts too",
        "“My year” as a picture for friends",
      ],
      screen: "A calendar of December in which the days with reading are coloured.",
    },
    garden: {
      room: "The greenhouse",
      heading: "Quill grows from your reading",
      text: "It never dies and never scolds you. If you stop for a while, it rests and waits.",
      points: [
        "{ages} ages and {levels} levels",
        "{furniture} pieces of furniture, {finds} finds from the sea, {clothes} clothes",
        "{rewards} rewards for real reading",
      ],
      screen: "The page of the hedgehog with its level and the reading time of today.",
    },
    lookout: {
      room: "The lookout",
      heading: "{freeBooks} free books on the horizon",
      text: "{freeReading} to read from Project Gutenberg and {freeListening} to listen to from LibriVox. Most are in English, a few in Bulgarian.",
      points: [
        "Search by title and author",
        "Adventure, mystery, science fiction and more",
        "Audiobooks come straight to your shelf",
      ],
      screen: "The screen “Free books” with a search, topics and covers.",
    },
  },
  zeros: {
    heading: "Four zeros we are proud of",
    list: [
      { big: "ads", text: "None on the start screen, none between the pages." },
      { big: "euros", text: "Everything in {name} is free today." },
      { big: "sign-ups", text: "Open it and read. A profile is your choice." },
      { big: "uploaded books", text: "Your books stay on your own device." },
    ],
  },
  numbers: {
    heading: "{name} in numbers",
    list: [
      { big: "{formatCount}", text: "kinds of files it opens" },
      { big: "{freeBooks}", text: "free books and audiobooks" },
      { big: "{levels}", text: "levels of the hedgehog" },
      { big: "{rewards}", text: "rewards for reading" },
      { big: "{furniture}", text: "pieces of furniture" },
      { big: "{finds}", text: "finds from the sea" },
      { big: "{voices}", text: "Bulgarian voices" },
      { big: "{visitors}", text: "guests from famous books" },
    ],
  },
  formats: {
    heading: "{formatCount} kinds of files",
    lead: "{name} opens {bookFormats} kinds of books and documents, {comicFormats} kinds of comics and {audioFormats} kinds of audio.",
    groups: { books: "Books and documents", comics: "Comics", audio: "Audiobooks" },
    protection:
      "Only files without copy protection (DRM) open. When a file is locked, the app tells you at once.",
    more: "See all formats",
  },
  getTheApp: {
    heading: "Come aboard",
    states: { soon: "Coming soon", later: "Later" },
    scan: "On a computer? Point the camera of your phone here.",
    picture: "The bookshelf in {name}.",
    platforms: {
      web: {
        name: "Web",
        how: "Opens in the browser of a phone, a tablet or a computer. Put it on your home screen and it works offline too.",
        link: "Open {name}",
      },
      android: {
        name: "Android",
        how: "From Google Play, reading your books from the storage of the phone.",
        link: "Open Google Play",
      },
      iphone: {
        name: "iPhone and iPad",
        how: "Today through Safari: Share, then Add to Home Screen. Later from the App Store too.",
        link: "Open the App Store",
      },
    },
  },
  questionsHeading: "Questions and answers",
  questions: [
    {
      question: "What is {name}?",
      answer:
        "{name} is a free app in which you read and listen to your own books. A hedgehog called Quill grows from the time you spend with a book, and lives on a ship that gets larger and larger.",
    },
    {
      question: "Is {name} free?",
      answer: "Yes. Everything in {name} is free today, and there are no ads.",
    },
    {
      question: "Do I need an account?",
      answer:
        "No. Open the app and read. A profile is your choice, and it carries the hedgehog and your reading time to your other devices. For now a profile needs an invitation.",
    },
    {
      question: "Where do the books come from?",
      answer:
        "From you: {name} opens the files you already have. It also has a list of {freeBooks} free books and audiobooks from Project Gutenberg and LibriVox.",
    },
    {
      question: "Are my books uploaded anywhere?",
      answer:
        "No. Your books stay on your own device. We do not receive them and do not know which they are.",
    },
    {
      question: "Does {name} work offline?",
      answer:
        "Yes. Once it has been opened with the internet, the app and the books on your shelf open without it too.",
    },
    {
      question: "Does {name} open books bought from Amazon?",
      answer:
        "Not when they have copy protection (DRM). {name} opens MOBI and AZW3 files without protection, and it does not remove the protection of a file.",
    },
    {
      question: "What happens to the hedgehog when I do not read?",
      answer:
        "Nothing bad. It curls up into a ball and waits for you. It never dies, and a level once reached is never lost.",
    },
    {
      question: "What age is {name} for?",
      answer: "{name} is for readers aged {minimumAge} and over.",
    },
  ],
  ending: {
    heading: "One more page before sleep?",
    text: "Quill has already lit the lamp.",
    picture: "A great ship with a hedgehog on board sails through the night.",
  },
};
