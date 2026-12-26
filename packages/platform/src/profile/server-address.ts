// Where our server is. A file of its own: the build of the app reads it too, for the security policy.

/** Our server, `edge/`. The security policy lets the app talk to it and to nobody else (`app/build/security-policy.ts`). */
export const SERVER = "https://api.hoglit.com";
