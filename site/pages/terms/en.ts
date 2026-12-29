// The terms of the profile in English. They hold for the free profile only: Pro gets its own before it is sold.
import type { TextPageTexts } from "../text-page.ts";

/** The texts of the terms in English. */
export const TERMS_EN: TextPageTexts = {
  title: "Terms of the {name} profile",
  description: "What the {name} profile does, who it is for and how it ends.",
  back: "Back to {name}",
  changedOn: "Last updated:",
  inShort:
    "The profile is optional and free. {name} works without it too. You accept these terms by signing in, and they end when you delete the profile.",
  sections: [
    {
      heading: "Who we are",
      paragraphs: ["{ownerName}, Bulgaria. Write to us at {supportMail}."],
    },
    {
      heading: "What the profile does",
      paragraphs: [
        "It keeps your hedgehog and your reading on our server, so that you have them on all your devices. You sign in with a Google account. The files of your books stay with you alone.",
      ],
    },
    {
      heading: "Who it is for",
      paragraphs: [
        "For people from 16. While we are trying it out the places are limited, and only for adults whom we have invited.",
      ],
    },
    {
      heading: "What we ask of you",
      paragraphs: [
        "Use only your own profile. Do not try to reach somebody else's, and do not disturb the work of the server.",
      ],
    },
    {
      heading: "What you can expect of us",
      paragraphs: [
        "We keep your profile and keep it within reach. The server may stop for a while now and then, but your books, your reading and your hedgehog are on your device too, and the app goes on working. If something is wrong, write to us and we will repair it.",
      ],
    },
    {
      heading: "How it ends",
      paragraphs: [
        "You can delete your profile at any time, without a reason and without a fee.",
        "We close it only in two cases: if it is used to seriously disturb other people or the server, or if it has not been used for 2 years. In the first case we say why, and you can object.",
        "If we ever stop the profiles, we will say so in the app at least 30 days before, so that you can take everything with “My data”.",
      ],
    },
    {
      heading: "Your data",
      paragraphs: ["We use it for your profile only. The privacy page says exactly what we keep."],
    },
    {
      heading: "If something changes",
      paragraphs: [
        "We say so in the app before it takes effect, and explain why. If you do not like the change, you can delete your profile.",
      ],
    },
    {
      heading: "Your rights",
      paragraphs: [
        "The law gives you rights as a consumer, and nothing here takes them away. Bulgarian law applies, and if you live elsewhere in the European Union, so does the protection of the law there.",
        "If we disagree, write to us first. You can also turn to the Bulgarian Commission for Consumer Protection: https://kzp.bg/",
      ],
    },
  ],
};
