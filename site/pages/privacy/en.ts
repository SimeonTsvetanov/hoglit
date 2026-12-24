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
    "{name} has no account, no ads and no tracking. What you choose stays on this device, and we cannot see it.",
  keptRecords: {
    language: "The language you choose.",
    firstRun: "That you have finished the first screen, so that it does not come back every time.",
    fact: "Changes that the app has to remember, such as a new look: what is new, the day, the time and your time zone.",
  },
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
        "To delete only what the app has recorded about your reading, open Settings, Privacy and press “Delete my reading history”. Everything about books that are no longer on the shelf is deleted too. The books on your shelf stay, each with its place, when it was last read and whether it is finished. Two numbers stay too, without a book and without a date: how much the hedgehog has grown, and on how many days you read.",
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
