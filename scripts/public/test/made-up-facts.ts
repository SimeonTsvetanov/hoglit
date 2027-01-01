// Facts for tests: the real ones with the platforms in a fixed state, so that no test depends on what is open today.
import { APP, type AppFacts, type Platform } from "../../../app.config.ts";

/** Nothing can be installed yet. The web app has its address already, and no page may link it. */
export const NOTHING_OPEN: AppFacts = {
  ...APP,
  platforms: [
    { id: "web", state: "soon", address: "https://app.example.com/" },
    { id: "android", state: "later" },
    { id: "iphone", state: "soon" },
  ],
};

/** Returns the facts of {@link NOTHING_OPEN} with one platform in another state. */
export function withPlatform(changed: Platform): AppFacts {
  return {
    ...NOTHING_OPEN,
    platforms: NOTHING_OPEN.platforms.map((platform) =>
      platform.id === changed.id ? changed : platform,
    ),
  };
}

/** The day the web app opens. */
export const WEB_APP_OPEN: AppFacts = withPlatform({
  id: "web",
  state: "available",
  address: "https://app.example.com/",
});

const SIGNS = { tagline: "it's <new>", description: `Tom & Ann's "books"` };

/** Every sign that HTML writes in another way, in the texts and in an address. */
export const WITH_SIGNS: AppFacts = {
  ...WEB_APP_OPEN,
  platforms: [
    ...WEB_APP_OPEN.platforms.filter(({ id }) => id !== "android"),
    {
      id: "android",
      state: "available",
      address: "https://store.example.com/app?id=x&hl=en",
    },
  ],
  about: { en: SIGNS, bg: SIGNS },
};
