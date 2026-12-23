// What Cloudflare keeps for a made-up account, and how a publication changes it. It behaves as the real one did on
// 2026-12-23, also where that is unkind: it takes a hash that is too short and calls the publication a success.
import type { UploadSession, VersionShare } from "../cloudflare.ts";
import type { UploadManifest } from "../upload-manifest.ts";

/** What goes wrong. Nothing does unless it is named. */
export interface Faults {
  /** The path of a file that answers HTTP 500 once it is published. */
  readonly brokenFile?: string;
  /** Whether the edge writes a script into a page that a browser asks for: always, or unless a header forbids it. */
  readonly analytics?: "always" | "unless forbidden";
  /** Whether the zone makes browsers report failed connections to Cloudflare. */
  readonly logsNetworkErrors?: boolean;
  /** Refuses a step, with words that repeat the token it came with. */
  readonly refuses?: "session" | "second group" | "publication" | "putting back";
  /** The connection breaks when the publication has happened, before the answer. */
  readonly losesAnswer?: boolean;
  /** How long the edge shows the old version after a change, in milliseconds. */
  readonly delay?: number;
  /** Another Worker that has the address already. */
  readonly domainOwner?: string;
}

/** A file as it was uploaded. */
export interface StoredFile {
  readonly content: Uint8Array;
  readonly contentType: string;
}

/** One version of the app: its files, and the text with the rules for headers. */
export interface StoredVersion {
  readonly manifest: UploadManifest;
  readonly headersText: string;
}

/** An upload that was opened and is not finished. */
interface OpenUpload {
  readonly manifest: UploadManifest;
  readonly missing: Set<string>;
}

/** The part of the metadata of a publication that the fake reads. */
export interface Metadata {
  readonly assets: { readonly jwt: string; readonly config: { readonly _headers: string } };
}

/** Everything the fake remembers. */
export interface Account {
  faults: Faults;
  /** Milliseconds since the beginning. It moves only when somebody waits. */
  clock: number;
  /** The one address that was attached, and the Worker to which it leads. */
  domain: { readonly hostname: string; readonly service: string } | undefined;
  readonly files: Map<string, StoredFile>;
  /** Upload token → its upload. */
  readonly uploads: Map<string, OpenUpload>;
  /** Completion token → the files it stands for. A used one is gone: it is good for one version. */
  readonly completions: Map<string, UploadManifest>;
  readonly versions: Map<string, StoredVersion>;
  /** The newest first. */
  readonly deployments: { readonly versions: readonly VersionShare[]; readonly at: number }[];
}

/** Returns an account without a Worker. */
export function createAccount(faults: Faults): Account {
  return {
    faults,
    clock: 0,
    domain: undefined,
    files: new Map(),
    uploads: new Map(),
    completions: new Map(),
    versions: new Map(),
    deployments: [],
  };
}

let tokens = 0;
/** Returns a token in the form of a real one, so that a test sees whether it is hidden like one. */
const nextToken = (): string => `eyJ${String((tokens += 1))}.made-up.token`;

/** Opens an upload. The missing files are asked for in two groups, when there are two. */
export function openUpload(account: Account, manifest: UploadManifest): UploadSession {
  const hashes = new Set(Object.values(manifest).map(({ hash }) => hash));
  const missing = [...hashes].filter((hash) => !account.files.has(hash));
  if (missing.length === 0) return { jwt: complete(account, manifest), buckets: [] };
  const jwt = nextToken();
  account.uploads.set(jwt, { manifest, missing: new Set(missing) });
  const [first, ...others] = missing;
  return { jwt, buckets: [first === undefined ? [] : [first], others].filter((g) => g.length > 0) };
}

/** Keeps uploaded files. Returns the completion token once none is missing. */
export async function keepFiles(
  account: Account,
  { manifest, missing }: OpenUpload,
  form: FormData,
): Promise<string | undefined> {
  for (const [hash, part] of form) {
    if (typeof part === "string") throw new Error(`${hash} is a text. Upload it as a file.`);
    const content = Buffer.from(await part.text(), "base64");
    // The type of the first upload stays, as with the real one.
    if (!account.files.has(hash)) account.files.set(hash, { content, contentType: part.type });
    missing.delete(hash);
  }
  return missing.size === 0 ? complete(account, manifest) : undefined;
}

function complete({ completions }: Account, manifest: UploadManifest): string {
  const token = nextToken();
  completions.set(token, manifest);
  return token;
}

/** Makes a version and shows it. Returns whether the completion token was good. */
export function publish(account: Account, { assets }: Metadata): boolean {
  const manifest = account.completions.get(assets.jwt);
  if (manifest === undefined) return false;
  account.completions.delete(assets.jwt);
  const id = `version-${String(account.versions.size + 1)}`;
  account.versions.set(id, { manifest, headersText: assets.config._headers });
  show(account, [{ version_id: id, percentage: 100 }]);
  return true;
}

/** Shows readers other versions from now on. */
export function show({ deployments, clock }: Account, versions: readonly VersionShare[]): void {
  deployments.unshift({ versions, at: clock });
}

/** Returns the version that the edge shows by now. */
export function findShown(account: Account): StoredVersion | undefined {
  const { deployments, clock, faults, versions } = account;
  const shown = deployments.find(({ at }) => clock >= at + (faults.delay ?? 0));
  return versions.get(shown?.versions[0]?.version_id ?? "");
}
