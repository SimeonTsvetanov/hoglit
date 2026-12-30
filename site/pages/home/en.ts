// The home page in English. Drafts for Moni (docs/DECISIONS.md, 2026-12-23, T-20).
import type { HomeTexts } from "./texts.ts";

/** The texts of the home page in English. */
export const HOME_EN: HomeTexts = {
  unreleased: {
    status: "{name} is being built. Nothing can be installed yet.",
    question: {
      question: "When can I install {name}?",
      answer: "Not yet, and there is no date. {name} will start as a web app.",
    },
  },
  howToGet: "How to get it",
  pictures: {
    boat: "A young hedgehog in a green knitted hat reads on a boat made of a book.",
    ages: {
      young: "The hedgehog at the start: a small one in a green knitted hat, with a picture book.",
      grown: "The hedgehog years later: glasses, a feathered hat and a thicker book.",
      old: "The hedgehog at the top: silver spines, a wreath with a star and a cloak like the night sky.",
    },
    level: "Level",
  },
  sections: {
    readAndListen: {
      heading: "Read a book, then listen to it",
      paragraphs: [
        "If you have a book both as text and as audio, {name} will keep them together as one book. Stop reading, put on your headphones, and the recording will go on from the same place.",
        "When the book carries its own audio timing, that place will be the same sentence. Otherwise {name} will find the same chapter, or about the same point in the book, and one tap will take you back. This will be free for your first book and part of Pro for the others.",
        "No recording? {name} will read the book aloud with the voice of your own device.",
      ],
    },
    hedgehog: {
      heading: "A hedgehog that grows as you read",
      paragraphs: [
        "You will give it a name on the first day. It will grow from the minutes you spend with a book, reading or listening, through 100 levels and six ages.",
        "It will never die and never scold you. If you stop for a while, it will rest and wait.",
        "Every level will bring a gift. Everything about the hedgehog will be free, and nothing of it will be for sale.",
        "Would you rather not see minutes and days? One switch in the settings will hide them, and the hedgehog will grow all the same.",
      ],
    },
    device: {
      heading: "Your books stay on your device",
      paragraphs: [
        "{name} will work without an account and, once it has been opened, without the internet. The books you add will stay on your own device exactly as they came. Our server will never store them.",
        "Signing in will be your choice. The server will then keep the hedgehog, its room and your reading: when, how long and from where to where. It will keep the list of your books only if you switch that on. So you find them again on a new phone. With Pro it will also keep your places, highlights and notes.",
      ],
    },
    formats: {
      heading: "What it will open",
      paragraphs: [
        "Books: {books}.",
        "Comics: {comics}.",
        "Audiobooks: {audio}.",
        "DRM-free files only. When a file is protected against copying, the app will say so and why it cannot open it.",
      ],
    },
  },
  plans: {
    heading: "What is free and what is Pro",
    freeHeading: "Free",
    free: [
      "Every format, and as many books as you like",
      "Reading: four page colours, a choice of fonts, bookmarks, highlights and notes",
      "Listening: speed, chapters and a sleep timer",
      "Reading aloud with the voice of your device",
      "A dictionary, and a list of the words you looked up",
      "The hedgehog, its room and the calendar of the month",
      "A backup of everything in one file",
      "Playing finished gamebooks, with one to start with",
      "Converting a book into another format, with pictures and a cover that your reader shows",
    ],
    proHeading: "Pro",
    pro: {
      "feature.sync": "Your places, highlights and notes, the same on all your devices",
      "feature.readlisten":
        "Going from the text to the audiobook and back at the same place; the first book is free",
      "feature.stats":
        "Reading speed, numbers for each book, comparisons, and all of it as a table",
      "feature.noteexport": "Notes that go to Obsidian, Notion or Readwise by themselves",
      "feature.aikeys": "AI tools that run with a key of your own",
      "feature.aivoice": "An AI voice that turns a book into an audiobook; one chapter is free",
      "feature.gamemaker": "Turning a book into a gamebook",
    },
    note: "Pro will be one purchase, not a subscription. It will be sold on Google Play first. The price will be announced before the launch.",
  },
  getTheApp: {
    heading: "Get the app",
    states: { soon: "Coming soon", later: "Later" },
    platforms: {
      web: {
        name: "Web app",
        how: "For the browser of a phone, a tablet or a computer. It is installed from the menu of the browser; on iPhone, in Safari: Share, then Add to Home Screen.",
        link: "Open the web app",
      },
      android: { name: "Android", how: "From Google Play.", link: "Open Google Play" },
      iphone: {
        name: "iPhone",
        how: "From the App Store. The web app is for iPhone too.",
        link: "Open the App Store",
      },
    },
  },
  questionsHeading: "Questions and answers",
  questions: [
    {
      question: "Will {name} be free?",
      answer:
        "Reading, listening and the hedgehog will be free, for as many books as you like. Pro will add more tools for one payment, without a subscription.",
    },
    {
      question: "Will I need an account?",
      answer:
        "No. Reading, listening and the hedgehog will work without one. Signing in will carry your hedgehog and your statistics over to another device, and with Pro also your places, highlights and notes.",
    },
    {
      question: "Where will the books come from?",
      answer:
        "From you: {name} will open the files you already have. A few classics will come with the app, and you will be able to search free libraries such as Project Gutenberg and LibriVox.",
    },
    {
      question: "Will {name} open books with DRM?",
      answer:
        "No. {name} will open only files without copy protection, and it will not remove the protection of a file.",
    },
    {
      question: "Will my books be sent to an AI?",
      answer:
        "Only if you ask for it. AI tools will run with a key of your own, and before each task {name} will show how much text it sends, to whom, and about how much it will cost.",
    },
    {
      question: "Which languages will {name} speak?",
      answer: "English and Bulgarian, from the first version.",
    },
    {
      question: "How old do I have to be?",
      answer: "{name} is made for readers aged {minimumAge} and over.",
    },
  ],
  contacts: { hello: "Write to us", support: "Help", privacy: "Privacy" },
  changedOn: "Last changed:",
};
