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
    "You can use {name} without signing in. Your books and your reading then stay on your device alone, and we cannot see them. If you sign in with Google, our server keeps your profile, so that you have it on your other devices too. There are no ads and no tracking, and we sell nothing.",
  keptRecords: {
    language: "The language you choose.",
    firstRun:
      "How far you are in the first steps, so that they go on from there, and do not come back once you are through.",
    hint: "Which hints have been shown, so that they do not come back.",
    readingSettings:
      "How you want the pages of your books to look: colour, size, spacing, margins, whether you turn pages or scroll down, how many pages stand side by side, whether words are split at the end of a line, how warm the light over them is and whether a book's own style is used, for you and for each book you open.",
    ownFont:
      "The fonts that you add for your books: the name of each, and which files belong to it, how large they are and which letters they have.",
    ownPageColours: "The two colours of the page that you make yourself.",
    playbackSpeed: "How fast you want each recording to be played.",
    recordingSound: "Whether its silences are skipped and its voice is made louder.",
    readingVoice:
      "Which voice of your device reads each language aloud, and how fast. Only voices that work without a server are offered, so the text of your book stays on the device. The six Bulgarian voices of the app work on the device too.",
    fact: "Changes that the app has to remember, such as a new look: what is new, the day, the time and your time zone. Also when a book was added or finished.",
    book: "Your books: title, authors, series and language, when you added each one, whether it is on your shelf, whether you want to read it next, and whether and when it was finished. A book of paper has only the title that you write. If you like: how many paws you give it, and your own sentence about it.",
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
      "A random number for each book that you have read, if you are signed in. The server sees only the number.",
    bookListChoice:
      "If a version before 0.45 asked you whether the list of your books may be kept in your profile: that it is no longer kept, and since when.",
    signedIn:
      "If you are signed in: the key to your profile, and a short mark of each record that is in it.",
    earlierGrowth:
      "If you delete your reading history: how much the hedgehog had grown and on how many days you had read, two numbers without a book and without a date. Beside them the random codes of the deleted entries, so that an older backup does not count them twice.",
    companionName: "The name that you have given the hedgehog.",
    reward:
      "Which rewards you have earned, by their names and without a day, and whether you have looked at each.",
    roomThing:
      "Which gifts of your hedgehog you have unwrapped, and where in its room you have put each.",
    openedFinds: "How many finds from the sea you have taken out of the boat.",
    voyage:
      "The highest level your hedgehog has reached, and how many cabins of its ship you have seen open.",
    cabinColours: "How you have painted the furniture of a cabin.",
    outfit: "What your hedgehog wears, and how many of its clothes you have seen.",
    dailyGoal: "Your goal for a day in minutes, if it is another than the usual one.",
    reminder:
      "Whether and at which hour the Android app reminds you to read, if you have changed it.",
    yearGoal: "How many books you want to finish in a year, if you have set that.",
    ownShelf: "The shelves you make: their names, and which books stand on them.",
    look: "The look you choose for the app, and a copy of that one word, so that it is there from the first moment.",
    swappedPages: "Whether you have swapped the two sides of a wide window.",
  },
  keptBookFiles:
    "The files of your books, exactly as you added them (several sound files of one book become one file), the pictures of their covers, the files of the fonts and the dictionaries that you add. If you download the six Bulgarian voices in a browser, their files too. A file that you send from another app waits here until it is on the shelf.",
  keptFiles: "The files of the app, so that it opens without a connection.",
  serverKeeps: [
    "The number of your profile: a scrambled code that does not show who you are. To find exactly your profile. Under our contract with you, until you delete the profile.",
    "Each time you read or listen: when, in which time zone, from where to where as numbers, for how long and how many words, how fast, and with which version of the app. The book is only a random number. To keep your statistics going on all your devices. Under our contract with you, until you delete it.",
    "When a book was added, removed or finished, again only by its random number, and when you earned each reward: the day, the time and the time zone. To show you the same rewards and statistics everywhere. Under our contract with you, until you delete it.",
    "Your hedgehog: name, level, rewards, clothes, room and daily goal. So that you do not lose it with a new phone. Under our contract with you, until you delete it.",
    "On which devices you are signed in. So that you do not have to sign in every time. Under our contract with you, for up to 180 days without use, and for at most a year after you signed in.",
    "When your profile was last used, and how many records were sent to it: in all, and on the last day. To delete forgotten profiles, and so that one profile cannot fill the server. For our legitimate interest in a server that works for everybody, until you delete the profile.",
  ],
  sections: {
    kept: {
      heading: "What {name} keeps on this device",
      paragraphs: [
        "We keep these because the app needs them to do what you ask. We use no cookies.",
        "While you listen on an Android phone, its lock screen shows the title. In a car with Android Auto, the screen of the car shows the titles and authors of your audiobooks. The phone hands them to the car, and we do not get them.",
        "The reminder to read on an Android phone is planned on the phone itself and comes from nowhere else. It shows the name of your hedgehog and how many minutes are left to your goal, never a book. The phone asks you first, and in Settings you turn it off.",
      ],
    },
    deleting: {
      heading: "How to delete it",
      paragraphs: [
        "Delete the data of {appHost} in your browser's settings. The app then begins again from the first screen. Your browser may also delete the data by itself when space runs out.",
        "Your books are part of this data, so keep their files somewhere else as well. Safari may also delete everything when you have not opened the app for seven days.",
        "A backup that you save is a copy of all this in one file, with your books if you want them. It is not locked: whoever has the file can read it. It goes only where you put it, we do not get it, and what you delete here stays in it until you delete the file as well.",
        "To remove one book, press the three dots below its cover and choose “Remove from the library”. For six seconds “Undo” brings it back. Then the book, its file and its cover are deleted from this device. Its title and authors, your place in it, when you read it and whether it is finished stay, so that your reading history stays whole and the same file opens where you were if you add it again.",
        "To delete only what the app has recorded about your reading, open Settings, Privacy and press “Delete my reading history”. Everything about books that are no longer on the shelf is deleted too. The books on your shelf stay, each with its place, when it was last read and whether it is finished. Two numbers stay too, without a book and without a date: how much the hedgehog has grown, and on how many days you read. What you have marked and written in books, and the words that you have looked up, stay until you remove them, also those from books that are off the shelf. If you are signed in, the history is deleted from the server too.",
      ],
    },
    reachesUs: {
      heading: "What reaches us",
      paragraphs: ["Without signing in, nothing of what the app keeps on your device. Only this:"],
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
    profile: {
      heading: "If you sign in with Google",
      paragraphs: [
        "Signing in is optional. With it, your hedgehog and your reading are on all your devices.",
      ],
    },
    serverKeeps: {
      heading: "What the server keeps",
      paragraphs: [
        "We never keep: the files of your books, their covers, their text, your notes, your name, your e-mail and your picture.",
        "A profile that has not been used for 2 years is deleted by itself. That is so for the server only. Nothing on your device is deleted.",
      ],
    },
    bookList: {
      heading: "Your books stay on your device",
      paragraphs: [
        "What you read can tell of your beliefs, your health or your private life. So the server never gets the titles, the authors or the files of your books: for the server a book is only a random number. Each device has its own shelf, and a book does not go from one device to another by itself.",
        "Versions before 0.45 had a switch that let the list of your books go along with the profile. It is gone. A list that was kept then is deleted from the server the next time one of your devices connects.",
      ],
    },
    google: {
      heading: "What Google gives us",
      paragraphs: [
        "Google tells us the number of your account there. We scramble it with a secret key and keep only the result. If Google also sends a name, an e-mail or a picture, we do not keep them. Your password never reaches us.",
        "Google knows that you sign in here, and its own rules hold for that: https://policies.google.com/privacy/",
      ],
    },
    deletingProfile: {
      heading: "How to delete your profile",
      paragraphs: [
        "In the app: “Delete my profile”. It happens at once and signs you out on all devices. Without the app: https://{appHost}/delete-profile/",
        "The backups of the database are gone within 30 days. Until then we keep only the scrambled number, so that a deleted profile does not come back by mistake.",
        "When you delete a single record, we keep a mark that it is gone, so that it is deleted on your other devices too. It holds only the code of the record. We delete it after about 6 months, or, when nothing newer has come to your profile by then, as soon as something does.",
      ],
    },
    reason: {
      heading: "Our reason in law",
      paragraphs: [
        "For the profile: our contract with you (Article 6(1)(b) of the GDPR). Its terms are here: https://{appHost}/terms/",
        "For everything else: our legitimate interest in delivering a safe, working app and in answering you (Article 6(1)(f) of the GDPR). You can object at any time. You do not have to give us anything, but without your internet address the app cannot load.",
      ],
    },
    others: {
      heading: "Who else is involved",
      paragraphs: [
        "Cloudflare (hosting, the server with the profiles and mail forwarding) and {mailProvider} (our mailbox). They may handle data outside the European Union.",
        "The database with the profiles is in the European Union, but a request itself may pass through another country. We have a contract with Cloudflare with the standard clauses of the EU, and we give you a copy if you ask.",
        "We do not sell your data, and we give it to nobody else. No decisions about you are made by machines.",
        "Three buttons hand something to somebody else, and only when you press them: “Share” gives the words you selected to the app you choose, “Translate” opens them in Google Translate, and “Share” under the picture of your hedgehog gives that picture to the app you choose. On it are the name of the hedgehog, its level and its ship. Google gets only the words that you translate, and its own rules hold for them: https://policies.google.com/privacy/",
        "The lists of free books are part of the app, so nobody learns what you look for in them. When you put one of these books on your shelf, your device gets it straight from its library: a recording of LibriVox from the Internet Archive, and in our Android app a book to read from Project Gutenberg. As with every page on the internet, the library then sees your internet address and which book you take, but nothing else from us. Its own rules hold for that: https://archive.org/about/terms/ and https://www.gutenberg.org/policy/",
      ],
    },
    rights: {
      heading: "Your rights",
      paragraphs: [
        "If you are signed in, “My data” gives you a copy of everything on the server, and “Delete my profile” deletes it. We do not know your name or your e-mail, so we cannot find your profile from a letter alone.",
        "You can ask us for a copy of your data, to correct it, delete it, limit its use or hand it over to you, and you can object. Write to {privacyMail}. What is only on your device we cannot see; you can delete it there yourself.",
        "You can also complain to the Bulgarian Commission for Personal Data Protection: 2 Prof. Tsvetan Lazarov Blvd, 1592 Sofia, kzld@cpdp.bg, or to the authority of your own country.",
      ],
    },
    age: {
      heading: "Age",
      paragraphs: [
        "{name} is for readers from {minimumAge}.",
        "Signing in with Google is for people from 16. We ask only whether you are 16 then, and do not keep the answer.",
      ],
    },
    owner: {
      heading: "Who we are",
      paragraphs: ["{ownerName}, Bulgaria, {privacyMail}. This is who answers for your data."],
    },
    changes: {
      heading: "Changes",
      paragraphs: [
        "If something changes, we change this page first. The date at the top says when that last was. If something changes for the profiles, we also say so in the app before it takes effect. If we want to use the data for something new, we ask again.",
      ],
    },
  },
};
