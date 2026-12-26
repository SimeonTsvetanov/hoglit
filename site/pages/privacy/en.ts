// The privacy page in English. Its wording comes from the legal review of 2026-12-23, shortened to what the app does today.
import type { PrivacyTexts } from "./texts.ts";

/** The texts of the privacy page in English. */
export const PRIVACY_EN: PrivacyTexts = {
  title: "What {name} keeps, and what reaches us",
  description:
    "What {name} keeps on your device, what reaches us when you open it, and your rights.",
  back: "Back to {name}",
  changedOn: "Last updated:",
  inShort:
    "{name} has no account, no ads and no tracking. Your books, your reading and what you choose stay on this device, and we cannot see them.",
  keptRecords: {
    language: "The language you choose.",
    firstRun:
      "How far you are in the first steps, so that they go on from there, and do not come back once you are through.",
    hint: "Which hints have been shown, so that they do not come back.",
    readingSettings:
      "How you want the pages of your books to look: colour, size, spacing, margins, how many pages stand side by side and whether a book's own style is used, for you and for each book you open.",
    ownFont:
      "The fonts that you add for your books: the name of each, and which files belong to it, how large they are and which letters they have.",
    ownPageColours: "The two colours of the page that you make yourself.",
    playbackSpeed: "How fast you want each recording to be played.",
    readingVoice:
      "Which voice of your device reads each language aloud, and how fast. Only voices that work without a server are offered, so the text of your book stays on the device.",
    fact: "Changes that the app has to remember, such as a new look: what is new, the day, the time and your time zone. Also when a book was added or finished.",
    book: "Your books: title, authors, series and language, when you added each one, whether it is on your shelf and whether it is finished.",
    edition:
      "About the file of each book: its format, its cover, its contents and how long each chapter is, of an audiobook also how long it plays.",
    file: "Which of these files are on this device, and how large they are.",
    arrival:
      "While a book is being added: the name, the size and the fingerprint of its file, a code that only the same file has. It is deleted once the book is on your shelf or the app has told you why it is not.",
    persistenceRequest:
      "That the app has asked your browser to keep all this for good, so that it does not ask every time.",
    unshownBook:
      "Which book is being opened, until its first page is there. If a book makes the app stop, the app then knows which one it was.",
    place:
      "Where you are in each book, with a few words of the text around that place, and when you last turned a page. In an audiobook, the second.",
    note: "Your bookmarks, highlights and notes: which book, the words you marked and their place in it, the colour, what you wrote, and when.",
    dictionary:
      "The dictionaries that you add: the name, the size and the number of words of each, and when you added it.",
    savedWord:
      "The words that you look up and a dictionary finds: the word, its meaning, the sentence around it, which book and where in it, and when you looked it up.",
    openSession:
      "The reading or listening that is going on now: the same as below, saved every 30 seconds until you close the book.",
    session:
      "Each time you read or listen: which book, from where to where, when and in which time zone, how long you did and how long the book only lay open, how many words, how much of the recording and how fast, and with which version of the app.",
    bookNumber:
      "A random number for each book that you have read, if you are signed in. Sign-in is not in the app yet, so there is none.",
    bookListChoice:
      "Whether the list of your books may be kept in your profile, and when you said so. Profiles are not in the app yet, so there is no answer.",
    signedIn:
      "If you are signed in: the key to your profile, and a short mark of each record that is in it. Sign-in is not in the app yet, so there is none.",
    earlierGrowth:
      "If you delete your reading history: how much the hedgehog had grown and on how many days you had read, two numbers without a book and without a date. Beside them the random codes of the deleted entries, so that an older backup does not count them twice.",
    companionName: "The name that you have given the hedgehog.",
    reward:
      "Which rewards you have earned, by their names and without a day, and whether you have looked at each.",
    roomThing:
      "Which gifts of your hedgehog you have unwrapped, and where in its room you have put each.",
    openedFinds: "How many finds from the sea you have taken out of the boat.",
    outfit: "What your hedgehog wears, and how many of its clothes you have seen.",
    dailyGoal: "Your goal for a day in minutes, if it is another than the usual one.",
    look: "The look you choose for the app, and a copy of that one word, so that it is there from the first moment.",
    swappedPages: "Whether you have swapped the two sides of a wide window.",
  },
  keptBookFiles:
    "The files of your books, exactly as you added them (several sound files of one book become one file), the pictures of their covers, the files of the fonts and the dictionaries that you add. A file that you send from another app waits here until it is on the shelf.",
  keptFiles: "The files of the app, so that it opens without a connection.",
  sections: {
    kept: {
      heading: "What {name} keeps on this device",
      paragraphs: [
        "We keep these because the app needs them to do what you ask. We use no cookies.",
      ],
    },
    deleting: {
      heading: "How to delete it",
      paragraphs: [
        "Delete the data of {appHost} in your browser's settings. The app then begins again from the first screen. Your browser may also delete the data by itself when space runs out.",
        "Your books are part of this data, so keep their files somewhere else as well. Safari may also delete everything when you have not opened the app for seven days.",
        "A backup that you save is a copy of all this in one file, with your books if you want them. It is not locked: whoever has the file can read it. It goes only where you put it, we do not get it, and what you delete here stays in it until you delete the file as well.",
        "To remove one book, press the three dots below its cover and choose “Remove from the shelf”. For six seconds “Undo” brings it back. Then the book, its file and its cover are deleted from this device. Its title and authors, your place in it, when you read it and whether it is finished stay, so that your reading history stays whole and the same file opens where you were if you add it again.",
        "To delete only what the app has recorded about your reading, open Settings, Privacy and press “Delete my reading history”. Everything about books that are no longer on the shelf is deleted too. The books on your shelf stay, each with its place, when it was last read and whether it is finished. Two numbers stay too, without a book and without a date: how much the hedgehog has grown, and on how many days you read. What you have marked and written in books, and the words that you have looked up, stay until you remove them, also those from books that are off the shelf.",
      ],
    },
    reachesUs: {
      heading: "What reaches us",
      paragraphs: ["Nothing of what the app keeps on your device. Only this:"],
    },
    loading: {
      heading: "When the app loads or updates",
      paragraphs: [
        "Our hosting company, Cloudflare, sees your internet address, the time, your browser and which files were asked for. It needs this to deliver the app and to keep it safe. We do not use it to find out who you are.",
        "We can see a sample of these requests for up to 31 days. How long Cloudflare keeps data for its own purposes is in its privacy policy: https://www.cloudflare.com/privacypolicy/",
      ],
    },
    writing: {
      heading: "When you write to us",
      paragraphs: [
        "We get your e-mail address and your message. We use them to answer you and to fix problems. We delete them at the latest one month after we finish talking.",
      ],
    },
    reason: {
      heading: "Our reason in law",
      paragraphs: [
        "Our legitimate interest in delivering a safe, working app and in answering you (Article 6(1)(f) of the GDPR). You can object at any time. You do not have to give us anything, but without your internet address the app cannot load.",
      ],
    },
    others: {
      heading: "Who else is involved",
      paragraphs: [
        "Cloudflare (hosting and mail forwarding) and {mailProvider} (our mailbox). They may handle data outside the European Union.",
        "We do not sell your data, and we give it to nobody else. No decisions about you are made by machines.",
      ],
    },
    rights: {
      heading: "Your rights",
      paragraphs: [
        "You can ask us for a copy of your data, to correct it, delete it, limit its use or hand it over to you, and you can object. Write to {privacyMail}. What is only on your device we cannot see; you can delete it there yourself.",
        "You can also complain to the Bulgarian Commission for Personal Data Protection: 2 Prof. Tsvetan Lazarov Blvd, 1592 Sofia, kzld@cpdp.bg, or to the authority of your own country.",
      ],
    },
    age: {
      heading: "Age",
      paragraphs: ["{name} is for readers from {minimumAge}. We do not ask how old you are."],
    },
    owner: {
      heading: "Who we are",
      paragraphs: ["{ownerName}, Bulgaria, {privacyMail}. This is who answers for your data."],
    },
    changes: {
      heading: "Changes",
      paragraphs: [
        "If something changes, we change this page first. The date at the top says when that last was.",
      ],
    },
  },
};
