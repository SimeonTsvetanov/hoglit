// Where our server is, and how Google knows the app. All of it is public: whoever looks into the app can read it. The server has
// the same number of the app in edge/wrangler.jsonc, and takes no proof that was made for another.

/** Our server, `edge/`. The security policy lets the app talk to it and to nobody else (`app/build/security-policy.ts`). */
export const SERVER = "https://api.hoglit.com";

/** The app at Google. The Android app names the same number, because the proof is for our server. */
export const GOOGLE_APP = {
  clientId: "1070955369012-mdgbqbnistau4bnd7vmhibrj3mejtv6f.apps.googleusercontent.com",
  /** The page `app/src/signed-in.ts`. Google sends nobody anywhere else. */
  returnAddress: "https://app.hoglit.com/signed-in",
} as const;

/** Where the app opens after that: on the screen that finds the answer of Google and goes on. */
export const PROFILE_ADDRESS = "/#main.profile";
