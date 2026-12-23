// The block "Get the app": a line in app.config.ts for each platform, with its state.
import type { AppFacts, Platform, PlatformId } from "../../app.config.ts";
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
export function renderGetTheApp({ platforms }: AppFacts, { getTheApp }: FilledTexts): Html {
  return html`<section class="section" id="get-the-app">
    <h2>${getTheApp.heading}</h2>
    <ul class="platforms">
      ${joinHtml(platforms.map((platform) => renderPlatform(platform, getTheApp)))}
    </ul>
  </section>`;
}

/** A platform that is not available has words where the link would be: a visitor never presses something dead. */
function renderPlatform(platform: Platform, { platforms, states }: FilledTexts["getTheApp"]): Html {
  const { name, how, link } = platforms[platform.id];
  const state = isAvailable(platform)
    ? html`<a class="button" href="${platform.address}">${link}</a>`
    : html`<p class="platform-state">${states[platform.state]}</p>`;
  return html`<li class="panel platform">
    ${ICONS[platform.id]}
    <div>
      <h3>${name}</h3>
      <p>${how}</p>
      ${state}
    </div>
  </li>`;
}
