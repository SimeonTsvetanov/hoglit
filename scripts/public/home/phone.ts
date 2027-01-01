// A phone with a real screen of the app in it.
import type { AppLanguage } from "@app/core/contracts";
import { html, type Html } from "../html.ts";

/** What it shows. */
interface PhoneScreen {
  /** The screens are taken in every language of the app. */
  readonly language: AppLanguage;
  /** The name of the picture in site/pictures/screens/. */
  readonly screen: string;
  /** What is on it, for a person who cannot see it. */
  readonly alt: string;
}

/** Returns the phone. */
export function renderPhone({ language, screen, alt }: PhoneScreen): Html {
  return html`<div class="phone">
    <img src="/screens/${language}/${screen}.avif" width="640" height="1385" alt="${alt}" />
  </div>`;
}
