// The bad screens of ../pages/bad-screens and what a screen check has to say about each. proof.spec.ts runs them.
import type { ScreenCheckName } from "./screen-checks.ts";

/** One fault, and the check that finds it. */
interface Proof {
  readonly check: ScreenCheckName;
  /** The name of a bad screen, without its layer. */
  readonly screen: string;
  /** How the sentence begins that a person then reads. */
  readonly says: string;
  /**
   * Other checks that may see the same fault: what is covered or cut off is not in the picture either, and axe wants a key
   * for every box that scrolls. Whether they do can depend on a few pixels that each browser draws its own way, so no
   * browser has to.
   */
  readonly also?: readonly ScreenCheckName[];
}

/** In the order in which the screens stand in index.html. */
export const PROOFS: readonly Proof[] = [
  { check: "cut", screen: "wide-banner", says: "The screen is 321 px wide and its page only 320." },
  {
    check: "cut",
    screen: "text-in-short-box",
    says: "“The Wonderful Wizard of Oz” reaches over the edge of p.short-box",
  },
  { check: "cut", screen: "text-left-of-page", says: "“Chapter one” reaches over the edge of" },
  {
    check: "cut",
    screen: "text-below-window",
    says: "“Chapter one” reaches over the edge of the window",
  },
  {
    check: "cut",
    screen: "label-outside-button",
    says: "“Choose another book” sticks out of its button",
  },
  { check: "cut", screen: "label-below-button", says: "“Settings” sticks out of its button" },
  { check: "cut", screen: "label-left-of-button", says: "“Settings” sticks out of its button" },
  {
    check: "cut",
    screen: "icon-button-in-short-box",
    says: "button “Search” reaches over the edge of div.cut-corner",
  },
  {
    check: "cut",
    screen: "start-of-row-lost",
    says: "“A row of covers that a finger pushes to …” reaches over the edge of div.sideways",
    also: ["axe"],
  },
  {
    check: "cut",
    screen: "last-of-list-lost",
    says: "“Five” reaches over the edge of div.cut-low",
    also: ["contrast", "axe"],
  },
  {
    check: "covered",
    screen: "picture-over-text",
    says: "“Chapter one” lies under circle in svg.picture.",
    also: ["contrast"],
  },
  {
    check: "covered",
    screen: "veil-over-text",
    says: "“Chapter one” lies under div.veiled.",
    also: ["contrast"],
  },
  { check: "covered", screen: "text-over-text", says: "“Chapter one” lies under p.pulled-up." },
  {
    check: "covered",
    screen: "bar-over-last-line",
    says: "“The last book” lies under div.bar.",
    also: ["contrast"],
  },
  {
    check: "covered",
    screen: "unseen-over-button",
    says: "A press on button “Settings” reaches div.over instead.",
  },
  {
    check: "covered",
    screen: "dot-between-probes",
    says: "“The Wonderful Wizard of Oz” lies under div.dot.",
  },
  {
    check: "covered",
    screen: "second-line-covered",
    says: "“The Wonderful Wizard” lies under div.on-last-line.",
    also: ["contrast"],
  },
  {
    check: "covered",
    screen: "gradient-over-text",
    says: "“Chapter one” lies under div.over-half.gradient.",
  },
  { check: "covered", screen: "image-over-text", says: "“Chapter one” lies under img.over-half." },
  {
    check: "covered",
    screen: "plate-over-text",
    says: "“Chapter one” lies under div.over-half.plate.",
  },
  {
    check: "covered",
    screen: "inert-over-text",
    says: "“Chapter one” lies under div.over-half.gold.",
  },
  {
    check: "covered",
    screen: "strip-over-book",
    says: "The page of the book lies under div.over-half.gold.",
  },
  { check: "covered", screen: "lines-on-each-other", says: "The lines of “A text that wraps" },
  { check: "contrast", screen: "pale-text", says: "“Chapter one” has a contrast of 4.47" },
  { check: "contrast", screen: "pale-title", says: "“Shelf” has a contrast of 2.99" },
  {
    check: "contrast",
    screen: "pale-and-nearly-large",
    says: "“Chapter one” has a contrast of 3.03 to what is behind it and needs 4.5.",
  },
  {
    check: "contrast",
    screen: "pale-on-gradient",
    says: "“A line that reaches from white to black” has a contrast of 1.",
  },
  { check: "contrast", screen: "faded-text", says: "“Chapter one” has a contrast of 2." },
  {
    check: "contrast",
    screen: "pale-icon",
    says: "button “Search” has no text, and its shape has a contrast of 2.9",
  },
  { check: "contrast", screen: "text-under-its-own-veil", says: "“Chapter one” cannot be seen" },
  { check: "contrast", screen: "see-through-text", says: "“Chapter one” has a contrast of 2.8" },
  {
    check: "contrast",
    screen: "pale-text-in-drawing",
    says: "“Chapter one” has a contrast of 2.99",
  },
  {
    check: "contrast",
    screen: "dark-between-probes",
    says: "“The Wonderful Wizard of Oz” has a contrast of 1.00",
  },
  { check: "contrast", screen: "faded-panel", says: "“Chapter one” has a contrast of 4.1" },
  {
    check: "contrast",
    screen: "icon-in-colour-of-button",
    says: "button “Search” has no text, and its shape has a contrast of 1.0",
  },
  { check: "contrast", screen: "pale-value", says: "input “Name” has a contrast of 3.03" },
  { check: "contrast", screen: "pale-placeholder", says: "input “Name” has a contrast of 2.99" },
  { check: "contrast", screen: "empty-book", says: "The page of the book shows nothing" },
  { check: "targets", screen: "small-button", says: "button “x” is 23x23 px and needs 24x24." },
  {
    check: "targets",
    screen: "small-main-action",
    says: "button “Start” is",
  },
  { check: "targets", screen: "narrow-button", says: "button “x” is 23x60 px and needs 24x24." },
  { check: "targets", screen: "small-link-in-a-row", says: "a “Terms” is" },
  { check: "targets", screen: "small-summary", says: "summary “x” is 23x23 px and needs 24x24." },
  { check: "targets", screen: "small-stop", says: "span “x” is 23x23 px and needs 24x24." },
  { check: "rest", screen: "endless-animation", says: "An animation of div.endless still runs." },
  { check: "rest", screen: "frame-loop", says: "Something asks for" },
  { check: "rest", screen: "endless-scenery", says: "An animation of div.endless still runs." },
  { check: "rest", screen: "long-animation", says: "An animation of div.long still runs." },
  {
    check: "rest",
    screen: "moved-by-timer",
    says: "The window changes while nobody does anything.",
  },
  { check: "focusRing", screen: "no-ring", says: "button “Search” hardly shows that it has" },
  { check: "focusRing", screen: "pale-ring", says: "button “Settings” hardly shows that it has" },
  {
    check: "focusRing",
    screen: "line-for-ring",
    says: "a “Settings” hardly shows that it has",
  },
  {
    check: "focusRing",
    screen: "line-under-switch",
    says: "input “Sound” hardly shows that it has the focus: 104 of 168",
  },
  {
    check: "focusRing",
    screen: "line-under-empty-switch",
    says: "input “Sound” hardly shows that it has the focus: 104 of 168",
  },
  {
    check: "focusRing",
    screen: "line-under-tick-box",
    // Without the numbers, and with the second check: each browser draws a tick box of its own, WebKit a pale one.
    says: "input “Sound” hardly shows that it has the focus: ",
    also: ["contrast"],
  },
  {
    check: "focusRing",
    screen: "ring-under-bar",
    says: "button “Settings” hardly shows that it has",
  },
  {
    check: "focusRing",
    screen: "hidden-radio-without-ring",
    says: "input “English” hardly shows that it has the focus: 0 of 96",
  },
  {
    check: "axe",
    screen: "field-without-name",
    says: "axe, label: Form elements must have labels",
  },
  { check: "axe", screen: "unknown-language", says: "axe, valid-lang: " },
  { check: "textSize", screen: "fixed-letters", says: "“Chapter one” stays 18 px high" },
  { check: "keyboard", screen: "heading-without-focus", says: "The focus is not in the screen" },
  {
    check: "keyboard",
    screen: "button-without-stop",
    says: "Neither Tab nor an arrow key reaches button “Settings”.",
  },
  {
    check: "keyboard",
    screen: "span-as-button",
    says: "Neither Tab nor an arrow key reaches span “Settings”.",
  },
  {
    check: "keyboard",
    screen: "order-turned-round",
    says: "Tab goes from button “Second” back to button “First”",
  },
  {
    check: "keyboard",
    screen: "order-goes-up",
    says: "Tab goes from button “Below” back to button “Above”",
  },
  {
    check: "keyboard",
    screen: "button-before-heading",
    says: "button “Back” stands before h1, which gets the focus",
  },
  {
    check: "keyboard",
    screen: "arrows-do-nothing",
    says: "Neither Tab nor an arrow key reaches button “Italic”.",
  },
  { check: "keyboard", screen: "trap", says: "Tab goes round in the screen and never leaves it." },
  {
    check: "keyboard",
    screen: "deaf-to-escape",
    says: "The screen has “Close”, but Escape does not",
  },
  {
    check: "keyboard",
    screen: "gone-without-close",
    says: "Escape closes the screen, which offers",
  },
  { check: "keyboard", screen: "focus-lost-on-close", says: "The focus is nowhere after Escape." },
];
