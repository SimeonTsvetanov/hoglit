// Random bytes and scrambled texts, written so that they fit into an address, a header and a database.
const TEXT = new TextEncoder();

/** Writes bytes with the letters of base64url, without the `=` at the end. */
export function writtenOut(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

/** Makes a text nobody can guess: 32 random bytes, 43 letters. */
export function unguessable(): string {
  return writtenOut(crypto.getRandomValues(new Uint8Array(32)));
}

/** Scrambles a text with SHA-256. The same text always gives the same 43 letters, and nothing leads back to it. */
export async function scrambled(text: string): Promise<string> {
  return writtenOut(new Uint8Array(await crypto.subtle.digest("SHA-256", TEXT.encode(text))));
}

/** Scrambles a text with a key (HMAC with SHA-256). Without the key nobody can try out which text it was. */
export async function scrambledWith(key: string, text: string): Promise<string> {
  const algorithm = { name: "HMAC", hash: "SHA-256" };
  const secret = await crypto.subtle.importKey("raw", TEXT.encode(key), algorithm, false, ["sign"]);
  return writtenOut(new Uint8Array(await crypto.subtle.sign("HMAC", secret, TEXT.encode(text))));
}
