// The API of the fake Cloudflare: finds what a request asks for, and refuses it without the token that belongs to it.
import type { VersionShare } from "../cloudflare.ts";
import type { Settings } from "../settings.ts";
import { WORKER_NAME } from "../target.ts";
import type { UploadManifest } from "../upload-manifest.ts";
import {
  type Account,
  type Faults,
  keepFiles,
  type Metadata,
  openUpload,
  publish,
  show,
} from "./fake-account.ts";

/** Made up. They belong to nobody. */
export const MADE_UP_SETTINGS: Settings = {
  apiToken: "made-up-api-token",
  accountId: "0123456789abcdef0123456789abcdef",
};

/** A request, and the form in it, where it has one. */
export interface Call {
  readonly request: Request;
  readonly form: FormData | undefined;
}

/** Returns the answer to one kind of request. */
type Answer = (call: Call, account: Account) => Promise<Response> | Response;

const SCRIPT = `/scripts/${WORKER_NAME}`;
/** Opens an upload. */
export const SESSION = `POST ${SCRIPT}/assets-upload-session`;
/** Takes a group of files. */
export const UPLOAD = "POST /assets/upload?base64=true";
/** Makes a version and shows it. */
export const PUBLICATION = `PUT ${SCRIPT}`;
/** Says which version is live. */
export const DEPLOYMENTS = `GET ${SCRIPT}/deployments`;
/** Shows a version from before. */
export const PUTTING_BACK = `POST ${SCRIPT}/deployments`;

/** Method and path → what is done. The host of the address stands in the query of one path, so it is cut off. */
const ANSWERS: Readonly<Record<string, Answer>> = {
  [SESSION]: async ({ request }, account) => {
    const { manifest } = (await request.json()) as { manifest: UploadManifest }; // because our own code wrote it
    return succeed(openUpload(account, manifest));
  },
  [UPLOAD]: async ({ request, form }, account) => {
    const upload = account.uploads.get(tokenOf(request));
    if (upload === undefined || form === undefined) {
      return refuse(401, `Unauthorized: ${tokenOf(request)}`);
    }
    const jwt = await keepFiles(account, upload, form);
    return jwt === undefined ? succeed({}, 202) : succeed({ jwt }, 201);
  },
  [PUBLICATION]: ({ form }, account) => {
    const metadata = form?.get("metadata");
    if (typeof metadata !== "string") return refuse(400, "there is no metadata");
    const isGood = publish(account, JSON.parse(metadata) as Metadata); // because our own code wrote it
    if (!isGood) return refuse(400, "the completion token is not valid");
    if (account.faults.losesAnswer === true) throw new TypeError("fetch failed");
    return succeed({});
  },
  [DEPLOYMENTS]: (_call, { deployments }) =>
    deployments.length === 0 ? refuse(404, "This Worker does not exist") : succeed({ deployments }),
  [PUTTING_BACK]: async ({ request }, account) => {
    const { strategy, versions } = (await request.json()) as {
      strategy: string;
      versions: readonly VersionShare[];
    }; // because our own code wrote it
    const total = versions.reduce((sum, { percentage }) => sum + percentage, 0);
    if (strategy !== "percentage" || total !== 100) return refuse(400, "not a whole deployment");
    show(account, versions);
    return succeed({});
  },
  "GET /domains": ({ request }, { domain, faults }) => {
    const hostname = new URL(request.url).searchParams.get("hostname");
    if (faults.domainOwner !== undefined) {
      return succeed([{ hostname, service: faults.domainOwner }]);
    }
    return succeed(domain?.hostname === hostname ? [domain] : []);
  },
  "PUT /domains": async ({ request }, account) => {
    account.domain = (await request.json()) as NonNullable<Account["domain"]>; // because our own code wrote it
    return succeed({});
  },
};

/** Which request a fault refuses. */
const REFUSED: Readonly<Record<NonNullable<Faults["refuses"]>, string>> = {
  session: SESSION,
  "second group": UPLOAD,
  publication: PUBLICATION,
  "putting back": PUTTING_BACK,
};

/** Returns method and path of a request, from the part that is the same for every account. */
export function stepOf({ method, url }: Request): string {
  const path = url.replace(/^.*\/workers(?=\/)/, "").replace(/\?hostname=.*/, "");
  return `${method} ${path}`;
}

/** Answers a request as Cloudflare's API does. */
export async function answerApi(call: Call, account: Account): Promise<Response> {
  const { request, form } = call;
  const step = stepOf(request);
  const token = tokenOf(request);
  // An upload has a token of its own and does not know the other one.
  if (step !== UPLOAD && token !== MADE_UP_SETTINGS.apiToken) {
    return refuse(401, `Unauthorized: ${token}`);
  }
  const isJson = request.headers.get("Content-Type") === "application/json";
  if (request.method !== "GET" && form === undefined && !isJson) return refuse(400, "not JSON");
  const { refuses } = account.faults;
  // Of the two groups the first passes, so that the upload stops in the middle.
  const isFirstGroup = step === UPLOAD && account.files.size === 0;
  if (refuses !== undefined && REFUSED[refuses] === step && !isFirstGroup) {
    return refuse(400, `not with ${token} of ${MADE_UP_SETTINGS.accountId}`);
  }
  return (await ANSWERS[step]?.(call, account)) ?? refuse(404, `There is no ${step}`);
}

function tokenOf(request: Request): string {
  return request.headers.get("Authorization")?.replace("Bearer ", "") ?? "";
}

function succeed(result: unknown, status = 200): Response {
  return Response.json({ success: true, errors: null, messages: null, result }, { status });
}

function refuse(status: number, message: string): Response {
  const errors = [{ code: 10000, message }];
  return Response.json({ success: false, errors, messages: [], result: null }, { status });
}
