// How to delete the profile without the app, in English. Google Play asks for the address of such a page.
import type { TextPageTexts } from "../text-page.ts";

/** The texts of the page in English. */
export const DELETE_PROFILE_EN: TextPageTexts = {
  title: "How to delete your {name} profile",
  description: "How to delete your {name} profile in the browser, without installing anything.",
  back: "Back to {name}",
  changedOn: "Last updated:",
  inShort: "You can do it here, in the browser, also without the app on your phone.",
  action: { text: "To my profile", href: "/#main.profile" },
  sections: [
    {
      heading: "The steps",
      paragraphs: [
        "Press “To my profile” and sign in with the same Google account.",
        "Press “Delete my profile” and confirm.",
      ],
    },
    {
      heading: "What is deleted",
      paragraphs: [
        "Everything that the server keeps for you: your reading, your hedgehog, the list of your books if it is on, and the sign-ins of all devices. It happens at once.",
        "The backups of the database are gone within 30 days. Until then we keep only the scrambled number of the profile, so that it does not come back by mistake.",
      ],
    },
    {
      heading: "What stays",
      paragraphs: [
        "What is on the devices themselves: your books, your reading and your hedgehog. To remove that too, delete the app, or the data of {appHost} in your browser's settings.",
      ],
    },
    {
      heading: "Only a part of the data",
      paragraphs: [
        "You delete your reading history in Settings, Privacy. The list of your books is deleted when you switch it off in the profile. The profile stays.",
      ],
    },
    {
      heading: "If it does not work",
      paragraphs: [
        "Write to {privacyMail}. We do not know your name or e-mail, so we cannot find your profile from a letter alone, but we will help you to sign in.",
      ],
    },
  ],
};
