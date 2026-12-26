// Every request to Cloudflare's API goes through here. This file sends the right token, knows the form in which every answer
// comes, and turns a refusal into a sentence that holds no secret.
import { z } from "zod";
import { ExpectedFailure } from "../shared/expected-failure.ts";
import type { Settings } from "./settings.ts";

/** The global `fetch`, or what stands in for it in a test. */
export type Fetch = typeof globalThis.fetch;

/** One request, about something in our account. */
interface CloudflareRequest {
  /** What it is for, as the failure message says it: "open an upload". */
  readonly purpose: string;
  readonly method: "GET" | "POST" | "PUT";
  /** The part of Cloudflare that is asked: its programs, or its databases. The programs by default. */
  readonly product?: "workers" | "d1";
  /** Follows `/accounts/<account id>/<product>` in the address. */
  readonly path: string;
  /** Sent as JSON, or as a form when it is one. */
  readonly body?: FormData | Readonly<Record<string, unknown>> | readonly unknown[];
  /** The token of one upload. It is sent in place of the API token. */
  readonly uploadToken?: string;
}

/**
 * Sends a request and returns the `result` of the answer.
 *
 * @throws {@link Refusal} when Cloudflare says no, and {@link ExpectedFailure} when it does not answer or its answer does
 * not have the expected shape.
 */
export type AskCloudflare = <Result>(
  request: CloudflareRequest,
  shape: z.ZodType<Result>,
) => Promise<Result>;

/** Cloudflare answered, and said no. */
export class Refusal extends ExpectedFailure {
  /** The HTTP status of the answer. */
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

const ACCOUNTS = "https://api.cloudflare.com/client/v4/accounts";
/** The longest a request may take. An upload is the slowest one. */
const REQUEST_LIMIT_MS = 60_000;

const CLOUDFLARE_ERROR = z.object({ code: z.number(), message: z.string() });
type CloudflareError = z.infer<typeof CLOUDFLARE_ERROR>;

/** The frame around every result (Cloudflare's API description, `workers_api-response-common`). */
const ANSWER = z.object({
  success: z.boolean(),
  errors: z.array(CLOUDFLARE_ERROR).nullish(),
  // It may be missing: a refusal has none, and its reason must not be lost for that.
  result: z.unknown().optional(),
});

/** The form of the tokens that Cloudflare makes for one upload: three parts, and the first begins like this. */
const UPLOAD_TOKEN = /eyJ[\w-]+(?:\.[\w-]+)*/g;

/** Returns the function through which everything is asked, for one account. */
export function connectToCloudflare(
  { apiToken, accountId }: Settings,
  fetch: Fetch,
): AskCloudflare {
  /** Neither Cloudflare's words nor Node's are ours, so either could repeat what we sent. */
  const hideSecrets = (text: string): string =>
    text
      .replaceAll(apiToken, "(the token)")
      .replaceAll(accountId, "(the account)")
      .replaceAll(UPLOAD_TOKEN, "(an upload token)");

  const send = async (request: CloudflareRequest): Promise<Response> => {
    const { purpose, method, product = "workers", path, body, uploadToken } = request;
    const authorization = { Authorization: `Bearer ${uploadToken ?? apiToken}` };
    try {
      return await fetch(`${ACCOUNTS}/${accountId}/${product}${path}`, {
        method,
        ...writeBody(body, authorization),
        signal: AbortSignal.timeout(REQUEST_LIMIT_MS),
      });
    } catch (error) {
      throw new ExpectedFailure(
        `Cloudflare did not answer when asked to ${purpose}: ${hideSecrets(describeError(error))}. ` +
          "Try again when the connection is back.",
      );
    }
  };

  return async (request, shape) => {
    const response = await send(request);
    const answer = ANSWER.safeParse(await readJson(response)).data;
    if (response.ok && answer === undefined) {
      throw new ExpectedFailure(
        `Cloudflare answered HTTP ${String(response.status)} when asked to ${request.purpose}, but the answer broke off or ` +
          "is not in the form it always has. So nobody knows whether it was done. Run the command again.",
      );
    }
    if (!response.ok || answer?.success !== true) {
      const refusal = describeRefusal(request, response.status, answer?.errors ?? []);
      throw new Refusal(hideSecrets(refusal), response.status);
    }
    const result = shape.safeParse(answer.result);
    if (result.success) return result.data;
    throw new ExpectedFailure(
      `Cloudflare agreed to ${request.purpose}, but its answer has another shape than expected: ` +
        `${hideSecrets(z.prettifyError(result.error))}\nCompare scripts/publish/cloudflare.ts with its API description.`,
    );
  };
}

/** A form brings a content type of its own, with the sign that separates its parts. */
function writeBody(
  body: CloudflareRequest["body"],
  headers: Readonly<Record<string, string>>,
): Pick<RequestInit, "body" | "headers"> {
  if (body === undefined) return { headers };
  if (body instanceof FormData) return { headers, body };
  return {
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return undefined; // because a page in place of JSON is an answer too: the caller goes by its status
  }
}

function describeRefusal(
  { purpose, product, uploadToken }: CloudflareRequest,
  status: number,
  errors: readonly CloudflareError[],
): string {
  const reasons = errors.map(({ code, message }) => `${message} (${String(code)})`);
  const reason = reasons.length === 0 ? undefined : reasons.join("; ");
  const nextStep = findNextStep({ status, reason, product, uploadToken });
  return `Cloudflare refused to ${purpose}: HTTP ${String(status)}, ${reason ?? "no reason given"}. ${nextStep}`;
}

/** What is known about a request that was refused. */
interface Refused {
  readonly status: number;
  readonly reason: string | undefined;
  readonly product: CloudflareRequest["product"];
  readonly uploadToken: string | undefined;
}

function findNextStep({ status, reason, product, uploadToken }: Refused): string {
  if (status >= 500) {
    return "The fault is on Cloudflare's side: look at https://www.cloudflarestatus.com/ and try again later.";
  }
  if (status === 401 || status === 403) {
    if (product === "d1") {
      return 'Give CLOUDFLARE_API_TOKEN a token that also has the permission "D1: Edit" for this account.';
    }
    return uploadToken === undefined
      ? 'Give CLOUDFLARE_API_TOKEN a token with the permission "Workers Scripts: Edit" for this account.'
      : "Its upload token did not arrive. A proxy that writes its own Authorization header does that: publish from GitHub.";
  }
  if (reason !== undefined) return "Repair what it names, then run the command again.";
  return (
    "Wait a few minutes, then run the command again. When it is refused again, compare scripts/publish/cloudflare.ts with " +
    "Cloudflare's API description."
  );
}

/** Says what went wrong with a connection. Node keeps the reason one level deeper. */
export function describeError(error: unknown): string {
  if (!(error instanceof Error)) return String(error);
  return error.cause instanceof Error ? `${error.message}, ${error.cause.message}` : error.message;
}
