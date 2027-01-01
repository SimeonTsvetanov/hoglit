// The block "Get the app": a line in app.config.ts for each platform, with its state.
import type { AppFacts, Platform, PlatformId } from "../../app.config.ts";
import { renderAction } from "./action.ts";
import { renderPhone } from "./home/phone.ts";
import { html, joinHtml, type Html } from "./html.ts";
import { isAvailable, type FilledTexts } from "./texts.ts";

/**
 * Our own drawings, not store badges: Apple gives its badge only to an app that is in the App Store or can be ordered
 * there, and Google's rules are still to be read (docs/DECISIONS.md, 2026-12-23, T-20).
 */
const WINDOW_ICON = html`<svg class="platform-icon" viewBox="0 0 24 24" aria-hidden="true">
  <rect x="2" y="4" width="20" height="16" rx="3" />
  <path d="M2 9h20" />
</svg>`;
const PHONE_ICON = html`<svg class="platform-icon" viewBox="0 0 24 24" aria-hidden="true">
  <rect x="6" y="2" width="12" height="20" rx="3" />
  <path d="M10.500 18.500h3" />
</svg>`;
const ICONS: Readonly<Record<PlatformId, Html>> = {
  web: WINDOW_ICON,
  android: PHONE_ICON,
  iphone: PHONE_ICON,
};

/** Returns a line of plain text for each platform: its name, and its address or the words for its state. */
export function listPlatforms(
  facts: AppFacts,
  { getTheApp: { platforms, states } }: FilledTexts,
): readonly string[] {
  return facts.platforms.map((platform) => {
    const state = isAvailable(platform) ? platform.address : states[platform.state].toLowerCase();
    return `${platforms[platform.id].name}: ${state}`;
  });
}

/** Returns the block, in the order of the facts file. */
export function renderGetTheApp({ platforms }: AppFacts, texts: FilledTexts): Html {
  return html`<section class="band get" id="get-the-app">
    <h2>${texts.getTheApp.heading}</h2>
    <ul class="platforms">
      ${joinHtml(platforms.map((platform) => renderPlatform(platform, texts)))}
    </ul>
  </section>`;
}

/** A platform that is not available has words where the link would be: a visitor never presses something dead. */
function renderPlatform(platform: Platform, { getTheApp, language }: FilledTexts): Html {
  const { name, how, link } = getTheApp.platforms[platform.id];
  if (!isAvailable(platform)) {
    return html`<li class="platform">
      ${ICONS[platform.id]}
      <h3>${name}</h3>
      <p>${how}</p>
      <p class="platform-state">${getTheApp.states[platform.state]}</p>
    </li>`;
  }
  return html`<li class="platform platform--open">
    ${ICONS[platform.id]}
    <h3>${name}</h3>
    <p>${how}</p>
    ${renderAction({ address: platform.address, words: link })}
    ${platform.id === "web" ? renderScan(getTheApp.scan) : html``}
    ${renderPhone({ language, screen: "shelf", alt: getTheApp.picture })}
  </li>`;
}

/** The address of the web app as a code for the camera (site/pictures/scan.svg). Only a window wider than a phone shows it. */
const renderScan = (words: string): Html =>
  html`<div class="platform-scan">
    <img src="/scan.svg" width="96" height="96" alt="" loading="lazy" />
    <p>${words}</p>
  </div>`;
