// The page that compares the app with others, in English.
import type { CompareTexts } from "./texts.ts";

const SILENT = "not stated";

/** The texts of the page in English. */
export const COMPARE_EN: CompareTexts = {
  title: "{name} vs ReadEra, Moon+ Reader and Kindle",
  description:
    "An honest comparison of {name} with ReadEra, Moon+ Reader, Smart AudioBook Player and Kindle: files, audiobooks, ads, price. And when another app is better.",
  heading: "How we compare",
  lead: "{name} opens both your ebooks and your audiobooks, and one hedgehog grows from both. Most other apps are made for one of the two: reading or listening.",
  source:
    "On {readOn} we read their pages on Google Play, and all facts about them are from there. Where a page is silent, we write “not stated”.",
  homeHeading: "How we compare",
  homeLead: "Four large apps and {name}, row by row.",
  more: "See the whole comparison",
  feature: "What",
  yes: "Yes",
  silent: SILENT,
  rows: {
    ownBooks: "Your own ebooks",
    ownAudio: "Your own audio files",
    comics: "CBZ and CBR comics",
    companion: "A companion that grows",
    ads: "Ads",
    price: "Price",
    where: "Where",
    installs: "Downloads on Google Play",
  },
  ours: {
    ownBooks: "Yes, {bookFormats} kinds",
    ownAudio: "Yes, {audioFormats} kinds",
    comics: "Yes",
    companion: "Yes, from reading and listening",
    ads: "None",
    price: "Free",
    where: "Browser of a phone, tablet or computer; Android soon",
    installs: "Not there yet",
  },
  others: {
    readera: {
      ownBooks: "Yes, 12 kinds",
      ownAudio: SILENT,
      comics: SILENT,
      companion: SILENT,
      ads: "None",
      price: "Free",
      where: "Android",
      installs: "over 50 million",
    },
    moon: {
      ownBooks: "Yes, over 15 kinds",
      ownAudio: "only inside an EPUB3 book",
      comics: "Yes",
      companion: SILENT,
      ads: "Yes; none in the paid Pro",
      price: "Free; Pro is paid",
      where: "Android",
      installs: "over 10 million",
    },
    smart: {
      ownBooks: "No, only for listening",
      ownAudio: "Yes",
      comics: SILENT,
      companion: SILENT,
      ads: "None",
      price: "30 days in full, then basic or a one-time payment",
      where: "Android",
      installs: "over 5 million",
    },
    kindle: {
      ownBooks: "Yes, “documents and PDFs”",
      ownAudio: "Not stated; audiobooks are from Audible",
      comics: "Comics from the store",
      companion: SILENT,
      ads: "Marked as containing ads",
      price: "Free; books are bought",
      where: "Phone, tablet and Kindle e-reader",
      installs: "over 100 million",
    },
  },
  betterHeading: "When another app is the better choice",
  betterLead: "We are not the best for everybody. This is when we would send you to another app.",
  better: {
    readera:
      "Take ReadEra if you read DJVU or CHM, which {name} does not open, and want an app from Google Play today.",
    moon: "Take Moon+ Reader if you want dozens of settings for gestures and buttons, or read DJVU and CHM.",
    smart:
      "Take Smart AudioBook Player if you only listen, and play books on a speaker over Chromecast.",
    kindle:
      "Take Kindle if you buy books from Amazon: {name} does not open the ones with copy protection. And with an Audible audiobook you switch there from reading to listening at the same place.",
  },
  petsHeading: "And the others with a pet?",
  petsLead: "They are good too. This is how they differ, by their own pages.",
  pets: {
    readix:
      "Eight characters, a shelf of spines and a log for paper books, for EPUB, FB2, PDF, MOBI, AZW3, CBZ, DOCX and TXT. Its page does not mention audiobooks.",
    meow: "A white cat, over 75,000 books from Project Gutenberg and your own EPUB and PDF. It has ads, which the paid version removes.",
    epup: "Eleven companions with skills, a house and an island, for EPUB and PDF. Its page does not mention audiobooks.",
    crit: "A dragon that grows from listening. It opens your MP3, M4B, FLAC and WAV. Its page does not mention reading ebooks.",
  },
  oursHeading: "What {name} has",
  oursList: [
    "Ebooks, comics, documents and audiobooks on one shelf: {formatCount} kinds of files.",
    "A hedgehog that grows from reading, from listening and from time with a paper book.",
    "{voices} Bulgarian voices that read offline.",
    "A converter that works on your own device.",
    "Opens right in the browser, with nothing to install and no sign-up.",
    "English and Bulgarian.",
  ],
};
