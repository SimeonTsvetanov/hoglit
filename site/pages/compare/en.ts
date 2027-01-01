// The page that compares the app with others, in English.
import type { CompareTexts } from "./texts.ts";

const SILENT = "not stated";

/** The texts of the page in English. */
export const COMPARE_EN: CompareTexts = {
  title: "{name} vs ReadEra, Moon+ Reader and Kindle",
  description:
    "{name} next to ReadEra, Moon+ Reader, Smart AudioBook Player and Kindle: {formatCount} kinds of files, ebooks and audiobooks together, and no ads.",
  heading: "Why {name}",
  lead: "One app instead of two. {name} opens both your ebooks and your audiobooks, {formatCount} kinds of files, with no ads and nothing to pay. And one hedgehog grows from both.",
  source:
    "On {readOn} we read their pages on Google Play, and all facts about them are from there. Where a page is silent, we write “not stated”.",
  homeHeading: "Why {name}",
  homeLead: "Next to four large apps, row by row.",
  more: "See the whole comparison",
  feature: "What",
  yes: "Yes",
  silent: SILENT,
  rows: {
    formats: "Kinds of files",
    ownAudio: "Your own audiobooks",
    companion: "A companion that grows",
    voices: "Its own Bulgarian voices, offline",
    converter: "A book converter",
    where: "Where",
    ads: "Ads",
    price: "Price",
  },
  ours: {
    formats: "{formatCount}: ebooks, comics, documents and audio",
    ownAudio: "Yes, {audioFormats} kinds",
    companion: "Yes, from reading and listening",
    voices: "Yes, {voices}",
    converter: "Yes, on your own device",
    where: "Right in the browser: phone, tablet and computer",
    ads: "None",
    price: "Free",
  },
  others: {
    readera: {
      formats: "12",
      ownAudio: SILENT,
      companion: SILENT,
      voices: SILENT,
      converter: SILENT,
      where: "Android",
      ads: "None",
      price: "Free",
    },
    moon: {
      formats: "21",
      ownAudio: "only inside an EPUB3 book",
      companion: SILENT,
      voices: SILENT,
      converter: SILENT,
      where: "Android",
      ads: "Has ads; none in the paid Pro",
      price: "Free; Pro is paid",
    },
    smart: {
      formats: "Only audio",
      ownAudio: "Yes",
      companion: SILENT,
      voices: SILENT,
      converter: SILENT,
      where: "Android",
      ads: "None",
      price: "30 days in full, then basic or a one-time payment",
    },
    kindle: {
      formats: "“documents and PDFs”",
      ownAudio: "Not stated; audiobooks are from Audible",
      companion: SILENT,
      voices: SILENT,
      converter: SILENT,
      where: "Phone, tablet and Kindle e-reader",
      ads: "Marked as containing ads",
      price: "Free; books are bought",
    },
  },
  insteadHeading: "What you get on top",
  instead: {
    readera:
      "ReadEra is for reading. In {name} your audiobooks and comics stand next to your ebooks, a hedgehog grows from all of them, and everything opens on your computer too.",
    moon: "Moon+ Reader is free of ads only in the paid version. {name} has no ads for anybody, and your own MP3 and M4B files play as real audiobooks, with chapters and a sleep timer.",
    smart:
      "Smart AudioBook Player is only for listening. {name} plays the same files, and your ebooks, comics and documents stand on the same shelf.",
    kindle:
      "In Kindle you buy ebooks and audiobooks from Amazon. {name} is for the files that are yours already, and leaves them on your device.",
  },
  petsHeading: "And the others with a pet?",
  petsLead: "There the pet grows either from reading or from listening. Ours grows from both.",
  pets: {
    readix: "The pet grows from reading. Its page does not mention audiobooks.",
    meow: "A cat for your EPUB and PDF, with ads that the paid version removes. {name} opens {formatCount} kinds of files, without ads.",
    epup: "Companions for EPUB and PDF. Its page does not mention audiobooks.",
    crit: "The pet grows from listening. Its page does not mention reading ebooks.",
  },
  oursHeading: "All of this is in {name}",
  oursList: [
    "Ebooks, comics, documents and audiobooks on one shelf: {formatCount} kinds of files.",
    "A hedgehog that grows from reading, from listening and from time with a paper book.",
    "{freeBooks} free ebooks and audiobooks to take.",
    "{voices} Bulgarian voices that read offline.",
    "A converter that works on your own device.",
    "Opens right in the browser, with nothing to install and no sign-up.",
    "English and Bulgarian.",
  ],
};
