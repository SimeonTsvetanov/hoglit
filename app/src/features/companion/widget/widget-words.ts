// The one text that only the widget of a phone has. Apart from the others (../words.ts), which come with the first screen.
import { defineWords } from "@app/core/contracts";

/** The word on the button of the widget. */
export const widgetWords = defineWords({
  en: () => import("./words/widget-en.json"),
  bg: () => import("./words/widget-bg.json"),
});
